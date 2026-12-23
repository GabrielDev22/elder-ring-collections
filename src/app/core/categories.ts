import { CategorySlug } from './catalog.models';

/** How artwork is framed: screenshots fill the frame, transparent relic icons float on a glow. */
export type ArtStyle = 'scene' | 'portrait' | 'relic';

export type Realm = 'adversarios' | 'arsenal' | 'artes' | 'mundo' | 'reliquias';

export interface CategoryMeta {
  slug: CategorySlug;
  label: string;
  singular: string;
  tagline: string;
  icon: string;
  /** Accent color used for glows, chips and borders of this category. */
  accent: string;
  /** Rich categories get their own detail page; the rest show everything on a flip card. */
  hasDetail: boolean;
  realm: Realm;
  art: ArtStyle;
}

export const REALMS: { id: Realm; label: string; motto: string }[] = [
  { id: 'adversarios', label: 'Adversarios', motto: 'Aquello que aguarda en la penumbra' },
  { id: 'arsenal', label: 'Arsenal', motto: 'Acero, hueso y ceniza para el camino' },
  { id: 'artes', label: 'Artes arcanas', motto: 'Hechizos de las estrellas y del oro' },
  { id: 'mundo', label: 'Tierras y almas', motto: 'Lugares, rostros y orígenes' },
  { id: 'reliquias', label: 'Reliquias', motto: 'Lo que el viajero guarda en su morral' },
];

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    slug: 'jefes',
    label: 'Jefes',
    singular: 'Jefe',
    tagline: 'Semidioses, bestias y caballeros caídos que custodian las Tierras Intermedias.',
    icon: 'skull',
    accent: '#d4513f',
    hasDetail: true,
    realm: 'adversarios',
    art: 'scene',
  },
  {
    slug: 'criaturas',
    label: 'Criaturas',
    singular: 'Criatura',
    tagline: 'Lo que repta, vuela y acecha entre ruinas y pantanos.',
    icon: 'claw',
    accent: '#9fb35a',
    hasDetail: true,
    realm: 'adversarios',
    art: 'scene',
  },
  {
    slug: 'armas',
    label: 'Armas',
    singular: 'Arma',
    tagline: 'Espadas, hachas, arcos y sellos con su poder, escalado y requisitos.',
    icon: 'sword',
    accent: '#c3cdd8',
    hasDetail: true,
    realm: 'arsenal',
    art: 'relic',
  },
  {
    slug: 'escudos',
    label: 'Escudos',
    singular: 'Escudo',
    tagline: 'Rodelas y grandes escudos para resistir lo que viene.',
    icon: 'shield',
    accent: '#c98d4e',
    hasDetail: true,
    realm: 'arsenal',
    art: 'relic',
  },
  {
    slug: 'armaduras',
    label: 'Armaduras',
    singular: 'Armadura',
    tagline: 'Yelmos, torsos, guanteletes y grebas con su protección y resistencias.',
    icon: 'helm',
    accent: '#a7a093',
    hasDetail: true,
    realm: 'arsenal',
    art: 'relic',
  },
  {
    slug: 'municion',
    label: 'Munición',
    singular: 'Munición',
    tagline: 'Flechas y virotes, del hueso ardiente al rayo.',
    icon: 'arrow',
    accent: '#d8a873',
    hasDetail: false,
    realm: 'arsenal',
    art: 'relic',
  },
  {
    slug: 'cenizas-de-guerra',
    label: 'Cenizas de guerra',
    singular: 'Ceniza de guerra',
    tagline: 'Habilidades y afinidades que se imbuyen en el acero.',
    icon: 'ember',
    accent: '#ff8a3d',
    hasDetail: false,
    realm: 'arsenal',
    art: 'relic',
  },
  {
    slug: 'hechicerias',
    label: 'Hechicerías',
    singular: 'Hechicería',
    tagline: 'El saber de la piedra de brillo y las estrellas lejanas.',
    icon: 'star',
    accent: '#7fb0ff',
    hasDetail: true,
    realm: 'artes',
    art: 'relic',
  },
  {
    slug: 'encantamientos',
    label: 'Encantamientos',
    singular: 'Encantamiento',
    tagline: 'Plegarias al oro, al fuego y a los dragones.',
    icon: 'sun',
    accent: '#f0c75e',
    hasDetail: true,
    realm: 'artes',
    art: 'relic',
  },
  {
    slug: 'espiritus',
    label: 'Cenizas de espíritu',
    singular: 'Ceniza de espíritu',
    tagline: 'Restos en los que aún moran espíritus dispuestos a luchar a tu lado.',
    icon: 'wisp',
    accent: '#8fd8d2',
    hasDetail: false,
    realm: 'artes',
    art: 'relic',
  },
  {
    slug: 'lugares',
    label: 'Lugares',
    singular: 'Lugar',
    tagline: 'Castillos, catacumbas, iglesias y ruinas, con quién los habita.',
    icon: 'map',
    accent: '#cbb27a',
    hasDetail: true,
    realm: 'mundo',
    art: 'scene',
  },
  {
    slug: 'personajes',
    label: 'Personajes',
    singular: 'Personaje',
    tagline: 'Mercaderes, herreros y almas errantes, con sus palabras.',
    icon: 'mask',
    accent: '#c79bd8',
    hasDetail: false,
    realm: 'mundo',
    art: 'scene',
  },
  {
    slug: 'clases',
    label: 'Clases',
    singular: 'Clase',
    tagline: 'Los orígenes del Sinluz: atributos iniciales comparados.',
    icon: 'crest',
    accent: '#e6c98f',
    hasDetail: true,
    realm: 'mundo',
    art: 'portrait',
  },
  {
    slug: 'objetos',
    label: 'Objetos',
    singular: 'Objeto',
    tagline: 'Consumibles, herramientas y curiosidades del viaje.',
    icon: 'flask',
    accent: '#b7a27c',
    hasDetail: false,
    realm: 'reliquias',
    art: 'relic',
  },
  {
    slug: 'talismanes',
    label: 'Talismanes',
    singular: 'Talismán',
    tagline: 'Amuletos que otorgan favores a quien los porta.',
    icon: 'amulet',
    accent: '#dcb75c',
    hasDetail: false,
    realm: 'reliquias',
    art: 'relic',
  },
];

const BY_SLUG = new Map<string, CategoryMeta>(CATEGORIES.map((c) => [c.slug, c]));

export function categoryMeta(slug: string | null | undefined): CategoryMeta | undefined {
  return slug ? BY_SLUG.get(slug) : undefined;
}

export function isCategorySlug(value: unknown): value is CategorySlug {
  return typeof value === 'string' && BY_SLUG.has(value);
}

/** Router commands that open an entry: its detail page, or its card on the category page. */
export function entryLink(category: CategorySlug, id: string): {
  commands: string[];
  queryParams: Record<string, string> | null;
} {
  const meta = BY_SLUG.get(category);
  return meta?.hasDetail
    ? { commands: ['/', category, id], queryParams: null }
    : { commands: ['/', category], queryParams: { foco: id } };
}
