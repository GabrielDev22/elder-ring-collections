/**
 * Facade used by both the BFF routes (/api) and server-side rendering.
 * Everything returned here is a browser-safe DTO.
 */
import {
  CategoryList,
  CategorySlug,
  EntryDetail,
  GroupCount,
  Overview,
  SearchHit,
  SearchResult,
} from '../../app/core/catalog.models';
import { CATEGORIES, categoryMeta } from '../../app/core/categories';
import { Entry, nameKey } from './normalize';
import { GROUP_TITLES, METRICS, caption, card, detail, groupLabel, mediaPath, ref } from './present';
import { catalogStore } from './store';
import { ALL_RESOURCES, RESOURCE_BY_SLUG, SLUG_BY_RESOURCE } from './upstream';

export const SEARCH_MIN = 2;

/** "Mt. Gelmir · Mount Gelmir" says the same thing twice: name the region only when it adds something. */
function placeLine(location: string | null | undefined, region: string | null | undefined): string | null {
  const key = (text: string) => nameKey(text.replace(/\bMt\.?\s/g, 'Mount '));
  if (location && region && key(location).includes(key(region))) return location;
  return [location, region].filter(Boolean).join(' · ') || null;
}
export const SEARCH_MAX = 60;
const SEARCH_LIMIT = 40;

/** Same pick for everyone during a UTC day (keeps SSR and the client in agreement). */
function dailyPick<T>(list: T[], salt: number): T | null {
  if (!list.length) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  return list[(day * 7919 + salt) % list.length];
}

export const catalogService = {
  async overview(): Promise<Overview> {
    const all = await catalogStore.all();
    const featuredPool = (all.get('bosses') ?? []).filter((b) => b.imageUrl && b.description);
    const featured = dailyPick(featuredPool, 3);
    const lorePool = (all.get('npcs') ?? []).filter((n) => n.quote && n.quote.length > 30);
    const lore = dailyPick(lorePool, 11);
    return {
      totalEntries: [...all.values()].reduce((sum, list) => sum + list.length, 0),
      categories: CATEGORIES.map((c) => ({
        category: c.slug,
        total: all.get(RESOURCE_BY_SLUG[c.slug])?.length ?? 0,
      })),
      featured: featured
        ? {
            ...ref(featured),
            subtitle: placeLine(featured.location, featured.region),
            description: featured.description,
          }
        : null,
      lore: lore?.quote ? { quote: lore.quote, author: ref(lore), role: lore.role ?? null } : null,
    };
  },

  async list(slug: CategorySlug): Promise<CategoryList> {
    const resource = RESOURCE_BY_SLUG[slug];
    const entries = await catalogStore.entries(resource);
    const cross = resource === 'npcs' ? await catalogStore.cross() : null;
    const counts = new Map<string, number>();
    for (const entry of entries) {
      const label = groupLabel(entry);
      if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const groups: GroupCount[] = [...counts]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'es'));
    const metric = METRICS[resource];
    return {
      category: slug,
      total: entries.length,
      groupLabel: groups.length > 1 ? (GROUP_TITLES[resource] ?? null) : null,
      metricLabel: metric?.label ?? null,
      metricUnit: metric?.unit ?? null,
      groups: groups.length > 1 ? groups : [],
      items: entries.map((entry) => card(entry, cross)),
    };
  },

  /** Null when the entry does not exist or its category has no detail pages. */
  async detail(slug: CategorySlug, id: string): Promise<EntryDetail | null> {
    if (!categoryMeta(slug)?.hasDetail) return null;
    const resource = RESOURCE_BY_SLUG[slug];
    const entry = await catalogStore.byId(resource, id);
    if (!entry) return null;
    const [siblings, cross] = await Promise.all([catalogStore.entries(resource), catalogStore.cross()]);
    return detail(entry, { siblings, cross });
  },

  async search(rawQuery: string): Promise<SearchResult> {
    const query = rawQuery.trim().slice(0, SEARCH_MAX);
    const key = nameKey(query);
    if (key.length < SEARCH_MIN) return { query, total: 0, hits: [] };
    const all = await catalogStore.all();
    const scored: { entry: Entry; score: number }[] = [];
    for (const resource of ALL_RESOURCES) {
      for (const entry of all.get(resource) ?? []) {
        const score = matchScore(entry.name, key);
        if (score > 0) scored.push({ entry, score });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name, 'en'));
    const hits: SearchHit[] = scored.slice(0, SEARCH_LIMIT).map(({ entry }) => ({
      category: SLUG_BY_RESOURCE[entry.resource],
      id: entry.id,
      name: entry.name,
      image: mediaPath(entry),
      caption: groupLabel(entry) ?? caption(entry),
    }));
    return { query, total: scored.length, hits };
  },
};

function matchScore(name: string, key: string): number {
  const full = nameKey(name);
  if (full === key) return 1000;
  if (full.startsWith(key)) return 600 - full.length;
  const words = name.split(/[\s\-']+/).map(nameKey);
  if (words.some((w) => w.startsWith(key))) return 400 - full.length;
  if (full.includes(key)) return 200 - full.length;
  return 0;
}
