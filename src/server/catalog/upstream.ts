/**
 * Client for the public Elden Ring API. Server-only.
 */
import { CategorySlug } from '../../app/core/catalog.models';
import { config } from '../config';

export type ResourceName =
  | 'ammos'
  | 'armors'
  | 'ashes'
  | 'bosses'
  | 'classes'
  | 'creatures'
  | 'incantations'
  | 'items'
  | 'locations'
  | 'npcs'
  | 'shields'
  | 'sorceries'
  | 'spirits'
  | 'talismans'
  | 'weapons';

/** Public (Spanish) slug <-> upstream resource. The browser only ever knows the slugs. */
export const RESOURCE_BY_SLUG: Readonly<Record<CategorySlug, ResourceName>> = {
  jefes: 'bosses',
  criaturas: 'creatures',
  armas: 'weapons',
  escudos: 'shields',
  armaduras: 'armors',
  municion: 'ammos',
  'cenizas-de-guerra': 'ashes',
  hechicerias: 'sorceries',
  encantamientos: 'incantations',
  espiritus: 'spirits',
  lugares: 'locations',
  personajes: 'npcs',
  clases: 'classes',
  objetos: 'items',
  talismanes: 'talismans',
};

export const SLUG_BY_RESOURCE = Object.fromEntries(
  Object.entries(RESOURCE_BY_SLUG).map(([slug, resource]) => [resource, slug]),
) as Readonly<Record<ResourceName, CategorySlug>>;

export const ALL_RESOURCES = Object.values(RESOURCE_BY_SLUG);

export class UpstreamError extends Error {
  override readonly name = 'UpstreamError';
}

interface UpstreamPage {
  success?: boolean;
  total?: number;
  data?: unknown;
}

const PAGE_SIZE = 100;
const TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 3;
const MAX_CONCURRENCY = 4;

let active = 0;
const waiting: (() => void)[] = [];

/** Small semaphore so a cold start does not hammer the public API with dozens of parallel requests. */
async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENCY) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  active++;
  try {
    return await task();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getPage(resource: ResourceName, page: number): Promise<{ total: number; data: unknown[] }> {
  const url = `${config.upstreamBase}/${resource}?limit=${PAGE_SIZE}&page=${page}`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await withSlot(() =>
        fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' } }),
      );
      if (!response.ok) {
        throw new UpstreamError(`HTTP ${response.status}`);
      }
      const body = (await response.json()) as UpstreamPage;
      if (!body || !Array.isArray(body.data)) {
        throw new UpstreamError('Respuesta con formato inesperado');
      }
      const total = typeof body.total === 'number' && body.total >= 0 ? body.total : body.data.length;
      return { total, data: body.data };
    } catch (error) {
      lastError = error;
      if (attempt < MAX_ATTEMPTS) await sleep(350 * attempt);
    }
  }
  throw new UpstreamError(`No se pudo leer "${resource}" (página ${page})`, { cause: lastError });
}

/** Downloads every page of a resource. */
export async function fetchResource(resource: ResourceName): Promise<unknown[]> {
  const first = await getPage(resource, 0);
  const pages = Math.min(Math.ceil(first.total / PAGE_SIZE), 50);
  const rest = await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => getPage(resource, i + 1)),
  );
  return [first, ...rest].flatMap((page) => page.data);
}

/**
 * Upstream image URLs come from data we do not control: only HTTPS URLs on the API host,
 * under /images/, are ever fetched (no open proxy, no SSRF).
 */
export function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.host === config.upstreamImageHost &&
      url.pathname.startsWith('/images/') &&
      !url.pathname.includes('..') &&
      url.search === '' &&
      url.username === '' &&
      url.password === ''
    );
  } catch {
    return false;
  }
}
