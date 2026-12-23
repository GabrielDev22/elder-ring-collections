/**
 * In-memory catalog: downloads each upstream resource once, keeps it for `cacheTtlMs`,
 * refreshes it in the background (stale-while-revalidate) and builds cross references.
 */
import { config } from '../config';
import { Entry, locationCandidates, nameKey, normalizeResource } from './normalize';
import { ALL_RESOURCES, ResourceName, fetchResource } from './upstream';

interface Slot {
  entries: Entry[];
  byId: Map<string, Entry>;
  loadedAt: number;
}

export interface Dweller {
  bosses: Entry[];
  creatures: Entry[];
  npcs: Entry[];
}

export interface CrossIndex {
  /** Normalized name -> entry, used to turn drop names into links. */
  byName: Map<string, Entry>;
  /** Normalized location name -> location entry. */
  locationsByName: Map<string, Entry>;
  /** Location id -> bosses / creatures / NPCs found there. */
  dwellers: Map<string, Dweller>;
}

/** When two categories share a name, links prefer the first one listed here. */
const LINK_PRIORITY: ResourceName[] = [
  'weapons',
  'shields',
  'armors',
  'talismans',
  'spirits',
  'ashes',
  'sorceries',
  'incantations',
  'ammos',
  'items',
  'bosses',
  'creatures',
  'npcs',
  'classes',
  'locations',
];

class CatalogStore {
  private readonly slots = new Map<ResourceName, Slot>();
  private readonly inflight = new Map<ResourceName, Promise<Slot>>();
  private crossIndex: { version: string; value: CrossIndex } | null = null;

  async entries(resource: ResourceName): Promise<Entry[]> {
    return (await this.slot(resource)).entries;
  }

  async byId(resource: ResourceName, id: string): Promise<Entry | undefined> {
    return (await this.slot(resource)).byId.get(id);
  }

  async all(): Promise<Map<ResourceName, Entry[]>> {
    const loaded = await Promise.all(ALL_RESOURCES.map(async (r) => [r, await this.entries(r)] as const));
    return new Map(loaded);
  }

  async cross(): Promise<CrossIndex> {
    const all = await this.all();
    const version = ALL_RESOURCES.map((r) => this.slots.get(r)?.loadedAt ?? 0).join(':');
    if (this.crossIndex?.version !== version) {
      this.crossIndex = { version, value: buildCrossIndex(all) };
    }
    return this.crossIndex.value;
  }

  /** Loads everything in the background so the first visitor does not wait. */
  warmUp(): void {
    const started = Date.now();
    this.all()
      .then((all) => {
        const total = [...all.values()].reduce((sum, list) => sum + list.length, 0);
        console.log(`[catálogo] ${total} entradas cargadas en ${Date.now() - started} ms`);
      })
      .catch((error) => console.warn('[catálogo] Precarga fallida:', describe(error)));
  }

  private async slot(resource: ResourceName): Promise<Slot> {
    const current = this.slots.get(resource);
    if (current) {
      if (Date.now() - current.loadedAt > config.cacheTtlMs) {
        // Serve the stale copy now, refresh behind the scenes.
        this.load(resource).catch((error) =>
          console.warn(`[catálogo] No se pudo refrescar ${resource}:`, describe(error)),
        );
      }
      return current;
    }
    return this.load(resource);
  }

  private load(resource: ResourceName): Promise<Slot> {
    let pending = this.inflight.get(resource);
    if (!pending) {
      pending = fetchResource(resource)
        .then((records) => {
          const entries = normalizeResource(resource, records);
          if (!entries.length) throw new Error(`"${resource}" llegó vacío`);
          const slot: Slot = { entries, byId: new Map(entries.map((e) => [e.id, e])), loadedAt: Date.now() };
          this.slots.set(resource, slot);
          return slot;
        })
        .finally(() => this.inflight.delete(resource));
      this.inflight.set(resource, pending);
    }
    return pending;
  }
}

function buildCrossIndex(all: Map<ResourceName, Entry[]>): CrossIndex {
  const byName = new Map<string, Entry>();
  for (const resource of LINK_PRIORITY) {
    for (const entry of all.get(resource) ?? []) {
      const key = nameKey(entry.name);
      if (!byName.has(key)) byName.set(key, entry);
    }
  }

  const locationsByName = new Map<string, Entry>();
  for (const location of all.get('locations') ?? []) {
    const key = nameKey(location.name);
    if (!locationsByName.has(key)) locationsByName.set(key, location);
  }

  const dwellers = new Map<string, Dweller>();
  const place = (entry: Entry, bucket: keyof Dweller) => {
    const seen = new Set<string>();
    for (const candidate of locationCandidates(entry.location)) {
      const location = locationsByName.get(nameKey(candidate));
      if (!location || seen.has(location.id)) continue;
      seen.add(location.id);
      let found = dwellers.get(location.id);
      if (!found) {
        found = { bosses: [], creatures: [], npcs: [] };
        dwellers.set(location.id, found);
      }
      found[bucket].push(entry);
    }
  };
  for (const boss of all.get('bosses') ?? []) place(boss, 'bosses');
  for (const creature of all.get('creatures') ?? []) place(creature, 'creatures');
  for (const npc of all.get('npcs') ?? []) place(npc, 'npcs');

  return { byName, locationsByName, dwellers };
}

/** First location entry matching a free-form location text. */
export function findLocation(cross: CrossIndex, text: string | null | undefined): Entry | undefined {
  for (const candidate of locationCandidates(text)) {
    const found = cross.locationsByName.get(nameKey(candidate));
    if (found) return found;
  }
  return undefined;
}

export function describe(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : '';
    return `${error.message}${cause}`;
  }
  return String(error);
}

export const catalogStore = new CatalogStore();
