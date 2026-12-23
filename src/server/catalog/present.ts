/**
 * Builds the DTOs the browser receives (cards, detail pages) from clean entries:
 * Spanish labels, local media paths and only the fields the page actually shows.
 */
import {
  CardBack,
  EntryCard,
  EntryDetail,
  EntryRef,
  Fact,
  RefList,
  Stat,
  StatBlock,
} from '../../app/core/catalog.models';
import { categoryMeta } from '../../app/core/categories';
import { formatNumber } from '../../app/shared/format';
import { Entry, NamedValue, nameKey } from './normalize';
import { CrossIndex, findLocation } from './store';
import { ResourceName, SLUG_BY_RESOURCE } from './upstream';

const STAT_LABELS: Record<string, string> = {
  phy: 'Físico',
  mag: 'Mágico',
  fire: 'Fuego',
  light: 'Rayo',
  holy: 'Sagrado',
  crit: 'Crítico',
  boost: 'Estabilidad',
  sorc: 'Potencia de hechicería',
  inc: 'Potencia de encantamiento',
  range: 'Alcance',
  strike: 'Contundente',
  slash: 'Cortante',
  pierce: 'Perforante',
  immunity: 'Inmunidad',
  robustness: 'Robustez',
  focus: 'Concentración',
  vitality: 'Vitalidad',
  poise: 'Equilibrio',
};

const ATTRIBUTE_LABELS: Record<string, string> = {
  str: 'Fuerza',
  dex: 'Destreza',
  int: 'Inteligencia',
  fai: 'Fe',
  arc: 'Arcano',
  mixed: 'Mixto',
};

const ATTRIBUTE_SHORT: Record<string, string> = { str: 'FUE', dex: 'DES', int: 'INT', fai: 'FE', arc: 'ARC' };

const CLASS_STAT_LABELS: Record<string, string> = {
  vigor: 'Vigor',
  mind: 'Mente',
  endurance: 'Aguante',
  strength: 'Fuerza',
  dexterity: 'Destreza',
  intelligence: 'Inteligencia',
  faith: 'Fe',
  arcane: 'Arcano',
};

const GROUP_LABELS: Partial<Record<ResourceName, Record<string, string>>> = {
  weapons: {
    Axe: 'Hacha',
    Ballista: 'Balista',
    Bow: 'Arco',
    Claw: 'Garra',
    'Colossal Sword': 'Espada colosal',
    'Colossal Weapon': 'Arma colosal',
    Crossbow: 'Ballesta',
    'Curved Greatsword': 'Gran espada curva',
    'Curved Sword': 'Espada curva',
    Dagger: 'Daga',
    Fist: 'Puño',
    Flail: 'Mangual',
    'Glintstone Staff': 'Bastón de piedra de brillo',
    Greataxe: 'Gran hacha',
    Greatbow: 'Gran arco',
    'Great Spear': 'Gran lanza',
    Greatsword: 'Gran espada',
    Halberd: 'Alabarda',
    Hammer: 'Martillo',
    'Heavy Thrusting Sword': 'Gran estoque',
    Katana: 'Katana',
    'Light Bow': 'Arco ligero',
    Reaper: 'Guadaña',
    'Sacred Seal': 'Sello sagrado',
    Spear: 'Lanza',
    'Straight Sword': 'Espada recta',
    'Thrusting Sword': 'Estoque',
    Torch: 'Antorcha',
    Twinblade: 'Doble hoja',
    Warhammer: 'Martillo de guerra',
    Whip: 'Látigo',
  },
  shields: { 'Small Shield': 'Escudo pequeño', 'Medium Shield': 'Escudo mediano', Greatshield: 'Gran escudo' },
  armors: { Helm: 'Yelmo', 'Chest Armor': 'Torso', Gauntlets: 'Guanteletes', 'Leg Armor': 'Grebas' },
  items: {
    Reusable: 'Reutilizable',
    Consumable: 'Consumible',
    Misc: 'Varios',
    Cookbook: 'Recetario',
    'Key Item': 'Objeto clave',
    'Crystal Tear': 'Lágrima cristalina',
    'Info Item': 'Información',
  },
  ashes: {
    Flame: 'Llama',
    Standard: 'Estándar',
    Heavy: 'Pesada',
    Blood: 'Sangre',
    Occult: 'Oculta',
    'Flame Art': 'Arte de llama',
    Keen: 'Afilada',
    Magic: 'Mágica',
    Quality: 'Calidad',
    Cold: 'Gélida',
    Fire: 'Fuego',
    Sacred: 'Sagrada',
    Lightning: 'Rayo',
    Poison: 'Veneno',
    None: 'Sin afinidad',
  },
  ammos: { Pierce: 'Perforante', Strike: 'Contundente', Slash: 'Cortante', Standard: 'Estándar' },
  sorceries: ATTRIBUTE_LABELS,
  incantations: ATTRIBUTE_LABELS,
};

export const GROUP_TITLES: Partial<Record<ResourceName, string>> = {
  bosses: 'Región',
  weapons: 'Tipo',
  shields: 'Tipo',
  armors: 'Pieza',
  items: 'Tipo',
  ashes: 'Afinidad',
  ammos: 'Tipo',
  sorceries: 'Atributo principal',
  incantations: 'Atributo principal',
  locations: 'Región',
};

export const METRICS: Partial<Record<ResourceName, { label: string; unit: string | null }>> = {
  bosses: { label: 'Vida', unit: 'PV' },
  weapons: { label: 'Peso', unit: null },
  shields: { label: 'Peso', unit: null },
  armors: { label: 'Peso', unit: null },
  sorceries: { label: 'Coste', unit: 'PF' },
  incantations: { label: 'Coste', unit: 'PF' },
  spirits: { label: 'Coste', unit: 'PF' },
  classes: { label: 'Nivel', unit: null },
};

export function mediaPath(entry: Entry): string | null {
  return entry.imageUrl ? `/arte/${SLUG_BY_RESOURCE[entry.resource]}/${entry.id}` : null;
}

export function ref(entry: Entry): EntryRef {
  return {
    category: SLUG_BY_RESOURCE[entry.resource],
    id: entry.id,
    name: entry.name,
    image: mediaPath(entry),
  };
}

export function groupLabel(entry: Entry): string | null {
  if (!entry.group) return null;
  return GROUP_LABELS[entry.resource]?.[entry.group] ?? entry.group;
}

function valueOf(list: NamedValue[] | undefined, key: string): number | null {
  return list?.find((v) => v.key === key)?.value ?? null;
}

function scalingSummary(entry: Entry): string | null {
  const parts = (entry.scaling ?? []).map((s) => `${ATTRIBUTE_SHORT[s.key] ?? s.key} ${s.grade}`);
  return parts.length ? parts.join(' · ') : null;
}

function damageSummary(entry: Entry): string | null {
  const parts = (entry.attack ?? [])
    .filter((a) => a.value > 0 && ['phy', 'mag', 'fire', 'light', 'holy'].includes(a.key))
    .map((a) => `${STAT_LABELS[a.key]} ${formatNumber(a.value)}`);
  return parts.length ? parts.join(' · ') : null;
}

function firstSentence(text: string | null, max = 110): string | null {
  if (!text) return null;
  const sentence = /^.*?[.!?](\s|$)/.exec(text)?.[0].trim() ?? text;
  return sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}…` : sentence;
}

export function caption(entry: Entry): string | null {
  switch (entry.resource) {
    case 'bosses':
    case 'creatures':
      return entry.location ?? null;
    case 'weapons':
    case 'shields':
      return scalingSummary(entry);
    case 'armors': {
      const phy = valueOf(entry.negation, 'phy');
      const poise = valueOf(entry.resistance, 'poise');
      const parts = [
        phy !== null ? `Físico ${formatNumber(phy)}` : null,
        poise !== null ? `Equilibrio ${formatNumber(poise)}` : null,
      ].filter(Boolean);
      return parts.length ? parts.join(' · ') : null;
    }
    case 'ammos':
      return entry.passive ?? damageSummary(entry);
    case 'ashes':
      return entry.skill ?? null;
    case 'sorceries':
    case 'incantations':
    case 'spirits':
    case 'items':
    case 'talismans':
      return entry.effect ?? null;
    case 'locations':
      return firstSentence(entry.description);
    case 'npcs':
      return entry.role ?? null;
    case 'classes':
      return entry.level != null ? `Nivel inicial ${entry.level}` : null;
  }
}

function metric(entry: Entry): number | null {
  switch (entry.resource) {
    case 'bosses':
      return entry.hp ?? null;
    case 'weapons':
    case 'shields':
    case 'armors':
      return entry.weight ?? null;
    case 'sorceries':
    case 'incantations':
      return entry.cost ?? null;
    case 'spirits':
      return entry.fpCost ?? null;
    case 'classes':
      return entry.level ?? null;
    default:
      return null;
  }
}

function fact(label: string, value: string | number | null | undefined, link?: EntryRef | null): Fact | null {
  if (value === null || value === undefined || value === '') return null;
  return { label, value: typeof value === 'number' ? formatNumber(value) : value, link: link ?? null };
}

function facts(...list: (Fact | null)[]): Fact[] {
  return list.filter((f): f is Fact => f !== null);
}

function back(entry: Entry, cross: CrossIndex | null): CardBack {
  switch (entry.resource) {
    case 'ammos':
      return {
        description: entry.description,
        quote: null,
        facts: facts(
          fact('Tipo', groupLabel(entry)),
          fact('Daño', damageSummary(entry)),
          fact('Crítico', valueOf(entry.attack, 'crit')),
          fact('Efecto', entry.passive),
        ),
      };
    case 'ashes':
      return {
        description: entry.description,
        quote: null,
        facts: facts(fact('Afinidad', groupLabel(entry)), fact('Habilidad', entry.skill)),
      };
    case 'spirits':
      return {
        description: entry.description,
        quote: null,
        facts: facts(
          fact('Efecto', entry.effect),
          fact('Coste de PF', entry.fpCost || null),
          fact('Coste de PV', entry.hpCost || null),
        ),
      };
    case 'npcs': {
      const location = cross ? findLocation(cross, entry.location) : undefined;
      return {
        description: null,
        quote: entry.quote ?? null,
        facts: facts(fact('Rol', entry.role), fact('Ubicación', entry.location, location ? ref(location) : null)),
      };
    }
    case 'items':
      return {
        description: entry.description,
        quote: null,
        facts: facts(fact('Tipo', groupLabel(entry)), fact('Efecto', entry.effect), fact('Obtención', entry.obtainedFrom)),
      };
    default:
      return { description: entry.description, quote: null, facts: facts(fact('Efecto', entry.effect)) };
  }
}

export function card(entry: Entry, cross: CrossIndex | null = null): EntryCard {
  const meta = categoryMeta(SLUG_BY_RESOURCE[entry.resource]);
  return {
    id: entry.id,
    name: entry.name,
    image: mediaPath(entry),
    group: groupLabel(entry),
    caption: caption(entry),
    metric: metric(entry),
    back: meta?.hasDetail ? null : back(entry, cross),
  };
}

// ---------------------------------------------------------------------------
// Detail pages
// ---------------------------------------------------------------------------

export interface DetailContext {
  /** All entries of the same category, sorted by name. */
  siblings: Entry[];
  cross: CrossIndex;
}

function maxima(siblings: Entry[], pick: (e: Entry) => NamedValue[] | undefined): Map<string, number> {
  const result = new Map<string, number>();
  for (const sibling of siblings) {
    for (const { key, value } of pick(sibling) ?? []) {
      result.set(key, Math.max(result.get(key) ?? 0, value));
    }
  }
  return result;
}

function bars(
  title: string,
  values: NamedValue[] | undefined,
  siblings: Entry[],
  pick: (e: Entry) => NamedValue[] | undefined,
  note?: string,
): StatBlock | null {
  if (!values?.length) return null;
  const max = maxima(siblings, pick);
  const stats: Stat[] = values.map(({ key, value }) => ({
    key,
    label: STAT_LABELS[key] ?? key,
    value,
    max: Math.max(max.get(key) ?? value, 1),
  }));
  return { title, style: 'bars', stats, note };
}

function requirementBlock(entry: Entry, all: boolean): StatBlock | null {
  const keys = all ? ['int', 'fai', 'arc'] : (entry.requirements ?? []).map((r) => r.key);
  const stats: Stat[] = keys.map((key) => ({
    key,
    label: ATTRIBUTE_LABELS[key] ?? key,
    value: valueOf(entry.requirements, key) ?? 0,
    max: 99,
  }));
  return stats.length ? { title: 'Requisitos', style: 'requirements', stats } : null;
}

function gradeBlock(entry: Entry): StatBlock | null {
  if (!entry.scaling?.length) return null;
  return {
    title: 'Escalado',
    style: 'grades',
    note: 'De S (máximo) a E (mínimo): cuánto aumenta el daño con cada atributo.',
    stats: entry.scaling.map(({ key, grade }) => ({
      key,
      label: ATTRIBUTE_LABELS[key] ?? key,
      value: null,
      grade,
      max: 0,
    })),
  };
}

function pickRelated(pool: Entry[], self: Entry, limit = 10): EntryRef[] {
  const others = pool.filter((e) => e.id !== self.id);
  if (others.length <= limit) return others.map(ref);
  // Start right after the current entry so every page shows different neighbours.
  const start = Math.max(others.findIndex((e) => e.name.localeCompare(self.name) > 0), 0);
  return Array.from({ length: limit }, (_, i) => ref(others[(start + i) % others.length]));
}

function linkName(cross: CrossIndex, name: string): EntryRef | null {
  const target = cross.byName.get(nameKey(name));
  return target ? ref(target) : null;
}

/** Armor pieces of the same set share their name minus the last word ("Banished Knight Helm"). */
function armorSetKey(name: string): string {
  const words = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return words.length > 1 ? nameKey(words.slice(0, -1).join(' ')) : nameKey(name);
}

export function detail(entry: Entry, ctx: DetailContext): EntryDetail {
  const { siblings, cross } = ctx;
  const index = siblings.findIndex((e) => e.id === entry.id);
  const base: EntryDetail = {
    category: SLUG_BY_RESOURCE[entry.resource],
    id: entry.id,
    name: entry.name,
    image: mediaPath(entry),
    group: groupLabel(entry),
    description: entry.description,
    quote: null,
    facts: [],
    stats: [],
    lists: [],
    related: null,
    prev: index > 0 ? ref(siblings[index - 1]) : null,
    next: index >= 0 && index < siblings.length - 1 ? ref(siblings[index + 1]) : null,
    position: index + 1,
    total: siblings.length,
  };
  const blocks = (...list: (StatBlock | null)[]) => list.filter((b): b is StatBlock => b !== null);
  const lootList = (items: string[] | undefined): RefList[] =>
    items?.length
      ? [{ title: 'Botín', icon: 'loot', items: items.map((label) => ({ label, link: linkName(cross, label) })) }]
      : [];

  switch (entry.resource) {
    case 'bosses': {
      const location = findLocation(cross, entry.location);
      const sameRegion = siblings.filter((e) => e.region && e.region === entry.region);
      return {
        ...base,
        facts: facts(
          fact('Región', entry.region),
          fact('Ubicación', entry.location, location ? ref(location) : null),
          fact('Vida', entry.hp != null ? `${formatNumber(entry.hp)} PV` : 'Desconocida'),
          fact('Runas', entry.runes),
        ),
        lists: lootList(entry.drops),
        related: sameRegion.length > 1 ? { title: `Más jefes de ${entry.region}`, items: pickRelated(sameRegion, entry) } : null,
      };
    }
    case 'creatures': {
      const location = findLocation(cross, entry.location);
      const neighbours = location
        ? siblings.filter((e) => e.id !== entry.id && findLocation(cross, e.location)?.id === location.id)
        : [];
      return {
        ...base,
        facts: facts(
          fact('Ubicación', entry.location, location ? ref(location) : null),
          fact('Runas', entry.runes),
        ),
        lists: lootList(entry.drops),
        related: neighbours.length ? { title: `También en ${location!.name}`, items: neighbours.slice(0, 10).map(ref) } : null,
      };
    }
    case 'weapons':
    case 'shields': {
      const sameType = siblings.filter((e) => e.group && e.group === entry.group);
      return {
        ...base,
        facts: facts(fact('Tipo', groupLabel(entry)), fact('Peso', entry.weight)),
        stats: blocks(
          bars('Ataque', entry.attack, siblings, (e) => e.attack, 'Barras relativas al valor más alto de la categoría.'),
          bars('Defensa al bloquear', entry.defence, siblings, (e) => e.defence),
          gradeBlock(entry),
          entry.requirements?.length ? requirementBlock(entry, false) : null,
        ),
        related:
          sameType.length > 1 ? { title: `Más del tipo ${groupLabel(entry)?.toLowerCase()}`, items: pickRelated(sameType, entry) } : null,
      };
    }
    case 'armors': {
      const setKey = armorSetKey(entry.name);
      const set = siblings.filter((e) => e.id !== entry.id && armorSetKey(e.name) === setKey);
      return {
        ...base,
        facts: facts(fact('Pieza', groupLabel(entry)), fact('Peso', entry.weight)),
        stats: blocks(
          bars('Reducción de daño', entry.negation, siblings, (e) => e.negation, 'Barras relativas a la mejor pieza del compendio.'),
          bars('Resistencias', entry.resistance, siblings, (e) => e.resistance),
        ),
        related: set.length ? { title: 'Piezas del mismo conjunto', items: set.slice(0, 10).map(ref) } : null,
      };
    }
    case 'sorceries':
    case 'incantations': {
      const sameAttribute = siblings.filter((e) => e.group && e.group === entry.group);
      return {
        ...base,
        facts: facts(
          fact('Coste', entry.cost != null ? `${formatNumber(entry.cost)} PF` : null),
          fact('Ranuras de memoria', entry.slots),
          fact('Efecto', entry.effect),
          fact('Atributo principal', groupLabel(entry)),
        ),
        stats: blocks(requirementBlock(entry, true)),
        related:
          sameAttribute.length > 1
            ? { title: `Más que dependen de ${groupLabel(entry)?.toLowerCase()}`, items: pickRelated(sameAttribute, entry) }
            : null,
      };
    }
    case 'classes': {
      const attributes = entry.attributes ?? [];
      const max = Math.max(...siblings.flatMap((s) => (s.attributes ?? []).map((a) => a.value)), 1);
      return {
        ...base,
        facts: facts(
          fact('Nivel inicial', entry.level),
          fact('Suma de atributos', attributes.reduce((sum, a) => sum + a.value, 0)),
        ),
        stats: [
          {
            title: 'Atributos iniciales',
            style: 'radar',
            stats: attributes.map(({ key, value }) => ({ key, label: CLASS_STAT_LABELS[key] ?? key, value, max })),
            compare: siblings
              .filter((s) => s.id !== entry.id)
              .map((s) => ({ id: s.id, name: s.name, values: (s.attributes ?? []).map((a) => a.value) })),
          },
        ],
        related: { title: 'Otros orígenes', items: siblings.filter((s) => s.id !== entry.id).map(ref) },
      };
    }
    case 'locations': {
      const dwellers = cross.dwellers.get(entry.id);
      const toList = (title: string, icon: string, list: Entry[] | undefined): RefList | null =>
        list?.length ? { title, icon, items: list.map((e) => ({ label: e.name, link: ref(e) })) } : null;
      const sameRegion = siblings.filter((e) => e.region && e.region === entry.region);
      return {
        ...base,
        facts: facts(fact('Región', entry.region)),
        lists: [
          toList('Jefes que moran aquí', 'skull', dwellers?.bosses),
          toList('Criaturas', 'claw', dwellers?.creatures),
          toList('Personajes', 'mask', dwellers?.npcs),
        ].filter((l): l is RefList => l !== null),
        related: sameRegion.length > 1 ? { title: `Más lugares de ${entry.region}`, items: pickRelated(sameRegion, entry) } : null,
      };
    }
    default:
      return base;
  }
}
