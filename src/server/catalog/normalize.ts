/**
 * Turns raw upstream records (inconsistent, typo-ridden, sometimes with HTML debris)
 * into a clean internal model. Server-only: `imageUrl` holds the upstream address.
 */
import { ResourceName, isAllowedImageUrl } from './upstream';

export interface NamedValue {
  key: string;
  value: number;
}

export interface Grade {
  key: string;
  grade: string;
}

export interface Entry {
  resource: ResourceName;
  id: string;
  name: string;
  imageUrl: string | null;
  description: string | null;
  /** Canonical (English) facet value; translated when presented. */
  group: string | null;
  region?: string | null;
  location?: string | null;
  drops?: string[];
  runes?: number | null;
  hp?: number | null;
  weight?: number | null;
  attack?: NamedValue[];
  defence?: NamedValue[];
  negation?: NamedValue[];
  resistance?: NamedValue[];
  scaling?: Grade[];
  requirements?: NamedValue[];
  cost?: number | null;
  slots?: number | null;
  effect?: string | null;
  level?: number | null;
  attributes?: NamedValue[];
  fpCost?: number | null;
  hpCost?: number | null;
  skill?: string | null;
  quote?: string | null;
  role?: string | null;
  passive?: string | null;
  obtainedFrom?: string | null;
}

type Raw = Record<string, unknown>;

const EMPTY_TEXT = /^(-+|none|n\/a|null|unknown|\?+)$/i;

export function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/([a-z)\]])([.!?])([A-Z])/g, '$1$2 $3')
    .trim();
  return text && !EMPTY_TEXT.test(text) ? text : null;
}

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/^[≈~]\s*/, '');
  if (!/^-?[\d.,]+$/.test(text)) return null;
  // "25,376" / "10.000" are thousands; "3.5" / "0,7" are decimals.
  const normalized = /^\d{1,3}([.,]\d{3})+$/.test(text) ? text.replace(/[.,]/g, '') : text.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Free-form lists of places ("Stormhill Evergaol,, Stormveil Castle,", "Black Knife CatacombsSage's Cave"):
 * one comma-and-space between places and no trailing punctuation.
 */
export function cleanPlaces(value: unknown): string | null {
  const text = cleanText(value);
  if (!text) return null;
  const places = text
    .replace(/([a-z])([A-Z])/g, '$1, $2')
    .replace(/\s*[.,;]*\s*,[\s,]*/g, ', ')
    .replace(/[\s,.;]+$/, '');
  return places || null;
}

/** Lower-case alphanumeric key used to compare names across categories. */
export function nameKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/evergoal/g, 'evergaol')
    .replace(/[^a-z0-9]/g, '');
}

const REGION_FIXES: Record<string, string> = {
  liurniaofthelakes: 'Liurnia of the Lakes',
  liuniaofthelakes: 'Liurnia of the Lakes',
  altusplateau: 'Altus Plateau',
  altuspleateau: 'Altus Plateau',
  mountaintopsofthegiants: 'Mountaintops of the Giants',
  mountaintopofthegiants: 'Mountaintops of the Giants',
  limgrave: 'Limgrave',
  caelid: 'Caelid',
  weepingpeninsula: 'Weeping Peninsula',
  mountgelmir: 'Mount Gelmir',
  consecratedsnowfield: 'Consecrated Snowfield',
  dragonbarrow: 'Dragonbarrow',
};

export function canonicalRegion(value: unknown): string | null {
  const text = cleanText(value);
  if (!text) return null;
  return REGION_FIXES[nameKey(text)] ?? text;
}

const STAT_ALIASES: Record<string, string> = {
  phy: 'phy',
  physical: 'phy',
  mag: 'mag',
  magic: 'mag',
  fire: 'fire',
  ligt: 'light',
  light: 'light',
  lightning: 'light',
  holy: 'holy',
  crit: 'crit',
  critical: 'crit',
  boost: 'boost',
  guardboost: 'boost',
  sor: 'sorc',
  sorc: 'sorc',
  sorcery: 'sorc',
  inc: 'inc',
  incant: 'inc',
  incantation: 'inc',
  rng: 'range',
  strike: 'strike',
  slash: 'slash',
  pierce: 'pierce',
  immunity: 'immunity',
  robustness: 'robustness',
  focus: 'focus',
  vitality: 'vitality',
  death: 'vitality',
  poise: 'poise',
  pose: 'poise',
};

const ATTRIBUTE_ALIASES: Record<string, string> = {
  str: 'str',
  strength: 'str',
  dex: 'dex',
  dexterity: 'dex',
  int: 'int',
  intelligence: 'int',
  fai: 'fai',
  faith: 'fai',
  arc: 'arc',
  arcane: 'arc',
};

const GRADES = new Set(['S', 'A', 'B', 'C', 'D', 'E']);

function rawName(value: unknown): string {
  // Strips scraped HTML debris such as `e-color="">Mag` and trailing ':'.
  return typeof value === 'string' ? (value.split('>').pop() ?? '').trim() : '';
}

/** Parses `[{name, amount}]` lists, fixing aliases, debris and values glued to names (`Phy120`). */
function namedValues(list: unknown, aliases: Record<string, string>, order?: string[]): NamedValue[] {
  if (!Array.isArray(list)) return [];
  const seen = new Map<string, number>();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Raw;
    const name = rawName(raw['name']);
    const glued = /^([A-Za-z]+)(\d+(?:\.\d+)?)$/.exec(name);
    const key = aliases[(glued ? glued[1] : name).toLowerCase().replace(/[^a-z]/g, '')];
    if (!key || seen.has(key)) continue;
    let value = toNumber(raw['amount']);
    if (glued && (value === null || value === 0)) value = Number(glued[2]);
    if (value === null) continue;
    seen.set(key, value);
  }
  const entries = [...seen].map(([key, value]) => ({ key, value }));
  if (order) {
    entries.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  }
  return entries;
}

function grades(list: unknown): Grade[] {
  if (!Array.isArray(list)) return [];
  const result = new Map<string, string>();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Raw;
    const key = ATTRIBUTE_ALIASES[rawName(raw['name']).toLowerCase().replace(/[^a-z]/g, '')];
    const grade = typeof raw['scaling'] === 'string' ? raw['scaling'].trim().toUpperCase() : '';
    if (key && GRADES.has(grade) && !result.has(key)) result.set(key, grade);
  }
  return [...result].map(([key, grade]) => ({ key, grade }));
}

const ATTACK_ORDER = ['phy', 'mag', 'fire', 'light', 'holy', 'crit', 'sorc', 'inc', 'range'];
const DEFENCE_ORDER = ['phy', 'mag', 'fire', 'light', 'holy', 'boost'];
const NEGATION_ORDER = ['phy', 'strike', 'slash', 'pierce', 'mag', 'fire', 'light', 'holy'];
const RESISTANCE_ORDER = ['immunity', 'robustness', 'focus', 'vitality', 'poise'];
const ATTRIBUTE_ORDER = ['str', 'dex', 'int', 'fai', 'arc'];
const CLASS_STATS = ['vigor', 'mind', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith', 'arcane'];

const ARMOR_PIECES: Record<string, string> = {
  helm: 'Helm',
  chestarmor: 'Chest Armor',
  gauntlets: 'Gauntlets',
  gauntlet: 'Gauntlets',
  legarmor: 'Leg Armor',
};

const SHIELD_TYPES: Record<string, string> = {
  smallshield: 'Small Shield',
  smallshields: 'Small Shield',
  mediumshield: 'Medium Shield',
  mediumshields: 'Medium Shield',
  greatshield: 'Greatshield',
  greatshields: 'Greatshield',
};

const ITEM_TYPES: Record<string, string> = {
  reusable: 'Reusable',
  consumable: 'Consumable',
  misc: 'Misc',
  expandscraftingrepertoire: 'Cookbook',
  keyitem: 'Key Item',
  crystaltear: 'Crystal Tear',
  crystaltears: 'Crystal Tear',
  infoitem: 'Info Item',
};

function lookup(table: Record<string, string>, value: unknown): string | null {
  const text = cleanText(value);
  return text ? (table[nameKey(text)] ?? null) : null;
}

function drops(list: unknown): { items: string[]; runes: number | null } {
  if (!Array.isArray(list)) return { items: [], runes: null };
  const items: string[] = [];
  let runes: number | null = null;
  for (const value of list) {
    const text = cleanText(value);
    if (!text || /^other drops?$/i.test(text)) continue;
    const rune = /^([\d.,]+)\s*runes?$/i.exec(text);
    if (rune) {
      runes ??= toNumber(rune[1]);
      continue;
    }
    if (!items.some((existing) => nameKey(existing) === nameKey(text))) items.push(text);
  }
  return { items, runes };
}

/** A few location records hide their real region (and description) under a key named after it. */
function locationRegionAndDescription(raw: Raw): { region: string | null; description: string | null } {
  for (const key of Object.keys(raw)) {
    const region = REGION_FIXES[nameKey(key)];
    if (region && typeof raw[key] === 'string') {
      return { region, description: cleanText(raw[key]) };
    }
  }
  return { region: canonicalRegion(raw['region']), description: cleanText(raw['description']) };
}

function imageOf(raw: Raw): string | null {
  const value = raw['image'];
  return typeof value === 'string' && isAllowedImageUrl(value) ? value : null;
}

const ID_PATTERN = /^[a-z0-9]{10,48}$/;

export function normalizeRecord(resource: ResourceName, value: unknown): Entry | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Raw;
  const id = typeof raw['id'] === 'string' ? raw['id'].trim() : '';
  const name = cleanText(raw['name']);
  if (!ID_PATTERN.test(id) || !name) return null;

  const base: Entry = {
    resource,
    id,
    name,
    imageUrl: imageOf(raw),
    description: cleanText(raw['description']),
    group: null,
  };

  switch (resource) {
    case 'bosses': {
      const loot = drops(raw['drops']);
      const region = canonicalRegion(raw['region']);
      return {
        ...base,
        group: region,
        region,
        location: cleanPlaces(raw['location']),
        hp: toNumber(raw['healthPoints']),
        drops: loot.items,
        runes: loot.runes,
      };
    }
    case 'creatures': {
      const loot = drops(raw['drops']);
      return { ...base, location: cleanPlaces(raw['location']), drops: loot.items, runes: loot.runes };
    }
    case 'weapons':
    case 'shields': {
      const group =
        resource === 'shields' ? lookup(SHIELD_TYPES, raw['category']) : cleanText(raw['category']);
      return {
        ...base,
        group,
        weight: toNumber(raw['weight']),
        attack: namedValues(raw['attack'], STAT_ALIASES, ATTACK_ORDER),
        defence: namedValues(raw['defence'], STAT_ALIASES, DEFENCE_ORDER),
        scaling: grades(raw['scalesWith']),
        requirements: namedValues(raw['requiredAttributes'], ATTRIBUTE_ALIASES, ATTRIBUTE_ORDER),
      };
    }
    case 'armors':
      return {
        ...base,
        group: lookup(ARMOR_PIECES, raw['category']),
        weight: toNumber(raw['weight']),
        negation: namedValues(raw['dmgNegation'], STAT_ALIASES, NEGATION_ORDER),
        resistance: namedValues(raw['resistance'], STAT_ALIASES, RESISTANCE_ORDER),
      };
    case 'ammos':
      return {
        ...base,
        group: cleanText(raw['type']),
        attack: namedValues(raw['attackPower'], STAT_ALIASES, ATTACK_ORDER),
        passive: cleanText(raw['passive']),
      };
    case 'sorceries':
    case 'incantations': {
      const requirements = namedValues(raw['requires'], ATTRIBUTE_ALIASES, ATTRIBUTE_ORDER);
      return {
        ...base,
        group: mainAttribute(requirements),
        cost: toNumber(raw['cost']),
        slots: toNumber(raw['slots']),
        effect: cleanText(raw['effects']),
        requirements,
      };
    }
    case 'classes': {
      const stats = (raw['stats'] && typeof raw['stats'] === 'object' ? raw['stats'] : {}) as Raw;
      return {
        ...base,
        level: toNumber(stats['level']),
        attributes: CLASS_STATS.map((key) => ({ key, value: toNumber(stats[key]) ?? 0 })),
      };
    }
    case 'locations': {
      const { region, description } = locationRegionAndDescription(raw);
      return { ...base, description, group: region, region };
    }
    case 'npcs':
      return {
        ...base,
        quote: cleanText(raw['quote']),
        role: cleanText(raw['role']),
        location: cleanPlaces(raw['location']),
      };
    case 'items':
      return {
        ...base,
        group: lookup(ITEM_TYPES, raw['type']),
        effect: cleanText(raw['effect']),
        obtainedFrom: cleanText(raw['obtainedFrom']),
      };
    case 'talismans':
      return { ...base, effect: cleanText(raw['effect']) };
    case 'spirits':
      return {
        ...base,
        effect: cleanText(raw['effect']),
        fpCost: toNumber(raw['fpCost']),
        hpCost: toNumber(raw['hpCost']),
      };
    case 'ashes':
      return { ...base, group: cleanText(raw['affinity']), skill: cleanText(raw['skill']) };
  }
}

/** The attribute a spell leans on the most (its facet on the list page). */
function mainAttribute(requirements: NamedValue[]): string | null {
  const used = requirements.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  if (!used.length) return null;
  if (used.length > 1 && used[1].value === used[0].value) return 'mixed';
  return used[0].key;
}

/**
 * Same name and same content (ignoring id, image, case and spacing): the upstream repeats some
 * records under a new id. Same-name records that differ (two Godskin Apostle fights) are kept.
 */
function contentSignature(record: unknown): string | null {
  if (!record || typeof record !== 'object') return null;
  const { id: _id, image: _image, name, ...rest } = record as Raw;
  if (typeof name !== 'string') return null;
  const tidy = (_key: string, value: unknown) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().toLowerCase() : value;
  return `${nameKey(name)}|${JSON.stringify(rest, tidy)}`;
}

/** Normalizes a whole resource: drops invalid rows and repeated records, sorts by name. */
export function normalizeResource(resource: ResourceName, records: unknown[]): Entry[] {
  const byId = new Map<string, Entry>();
  const seen = new Set<string>();
  for (const record of records) {
    const signature = contentSignature(record);
    if (signature !== null) {
      if (seen.has(signature)) continue;
      seen.add(signature);
    }
    const entry = normalizeRecord(resource, record);
    if (entry && !byId.has(entry.id)) byId.set(entry.id, entry);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

/** Splits free-form location text ("Groveside Cave, Dragonbarrow Cave", "X in Y") into candidates. */
export function locationCandidates(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/,|;|\/|\s+in\s+|\s+-\s+|\(|\)/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 2);
}
