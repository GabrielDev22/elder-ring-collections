/**
 * Data contracts shared by the server (BFF) and the Angular app.
 *
 * These are the ONLY shapes that ever reach the browser: the server translates
 * the raw upstream records into them, so the browser never sees upstream URLs,
 * field names or anything the page does not display.
 */

export type CategorySlug =
  | 'jefes'
  | 'criaturas'
  | 'armas'
  | 'escudos'
  | 'armaduras'
  | 'municion'
  | 'cenizas-de-guerra'
  | 'hechicerias'
  | 'encantamientos'
  | 'espiritus'
  | 'lugares'
  | 'personajes'
  | 'clases'
  | 'objetos'
  | 'talismanes';

/** A lightweight pointer to another entry of the compendium. */
export interface EntryRef {
  category: CategorySlug;
  id: string;
  name: string;
  /** Local artwork path (`/arte/...`) or null when the entry has no artwork. */
  image: string | null;
}

export interface Fact {
  label: string;
  value: string;
  link?: EntryRef | null;
}

export interface CardBack {
  description: string | null;
  quote: string | null;
  facts: Fact[];
}

export interface EntryCard {
  id: string;
  name: string;
  image: string | null;
  /** Localized facet value used by the filter chips (weapon type, region, ...). */
  group: string | null;
  /** Short line under the name. */
  caption: string | null;
  /** Sortable number (weight, FP cost, HP, level...). */
  metric: number | null;
  /** Only for categories without a detail page: content of the card's back face. */
  back: CardBack | null;
}

export interface GroupCount {
  value: string;
  count: number;
}

export interface CategoryList {
  category: CategorySlug;
  total: number;
  groupLabel: string | null;
  metricLabel: string | null;
  metricUnit: string | null;
  groups: GroupCount[];
  items: EntryCard[];
}

export type StatStyle = 'bars' | 'grades' | 'requirements' | 'radar';

export interface Stat {
  key: string;
  label: string;
  value: number | null;
  /** Scaling letter (S, A, B...) for `grades` blocks. */
  grade?: string;
  /** Upper bound used to draw bars: the highest value of this stat in the category. */
  max: number;
}

export interface RadarSeries {
  id: string;
  name: string;
  values: number[];
}

export interface StatBlock {
  title: string;
  style: StatStyle;
  stats: Stat[];
  note?: string;
  /** Other series that can be overlaid on a radar (e.g. the other starting classes). */
  compare?: RadarSeries[];
}

export interface RefItem {
  label: string;
  link: EntryRef | null;
}

export interface RefList {
  title: string;
  icon: string;
  items: RefItem[];
}

export interface EntryDetail {
  category: CategorySlug;
  id: string;
  name: string;
  image: string | null;
  group: string | null;
  description: string | null;
  quote: string | null;
  facts: Fact[];
  stats: StatBlock[];
  lists: RefList[];
  related: { title: string; items: EntryRef[] } | null;
  prev: EntryRef | null;
  next: EntryRef | null;
  position: number;
  total: number;
}

export interface CategorySummary {
  category: CategorySlug;
  total: number;
}

export interface FeaturedEntry extends EntryRef {
  subtitle: string | null;
  description: string | null;
}

export interface LoreQuote {
  quote: string;
  author: EntryRef;
  role: string | null;
}

export interface Overview {
  totalEntries: number;
  categories: CategorySummary[];
  featured: FeaturedEntry | null;
  lore: LoreQuote | null;
}

export interface SearchHit extends EntryRef {
  caption: string | null;
}

export interface SearchResult {
  query: string;
  total: number;
  hits: SearchHit[];
}

/** Outcome of loading a page's data: lets pages render "not found" / "unavailable" states. */
export type Loaded<T> =
  | { status: 'ok'; data: T }
  | { status: 'not-found' }
  | { status: 'error' };
