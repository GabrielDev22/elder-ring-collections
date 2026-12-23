/**
 * Server-only configuration. Nothing in `src/server` may be imported from browser code:
 * this is where the upstream API address lives, and it must never reach the client bundle.
 */
import { randomBytes } from 'node:crypto';

const env = process.env;

function number(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveSessionSecret(): Buffer {
  const fromEnv = env['ER_SESSION_SECRET'];
  if (fromEnv && fromEnv.length >= 32) {
    return Buffer.from(fromEnv, 'utf8');
  }
  if (fromEnv) {
    console.warn('[seguridad] ER_SESSION_SECRET debe tener al menos 32 caracteres; se usa uno aleatorio.');
  } else if (env['NODE_ENV'] === 'production') {
    console.warn('[seguridad] ER_SESSION_SECRET no está definido: las sesiones se invalidarán en cada reinicio.');
  }
  return randomBytes(48);
}

function parseTrustProxy(value: string | undefined): boolean | number | string {
  if (!value) return false;
  if (value === 'true') return true;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}

const upstreamBase = (env['ER_API_BASE'] ?? 'https://eldenring.fanapis.com/api').replace(/\/+$/, '');

export const config = {
  upstreamBase,
  /** Images are only proxied from this host, over HTTPS, under /images/. */
  upstreamImageHost: new URL(upstreamBase).host,
  cacheTtlMs: number(env['ER_CACHE_TTL_HOURS'], 12) * 60 * 60 * 1000,
  sessionSecret: resolveSessionSecret(),
  sessionTtlSeconds: number(env['ER_SESSION_TTL_MINUTES'], 240) * 60,
  trustProxy: parseTrustProxy(env['TRUST_PROXY']),
  isProduction: env['NODE_ENV'] === 'production',
  /** Requests per minute per IP. */
  limits: {
    api: number(env['ER_RATE_API'], 120),
    media: number(env['ER_RATE_MEDIA'], 900),
    pages: number(env['ER_RATE_PAGES'], 150),
  },
  mediaCacheBytes: number(env['ER_MEDIA_CACHE_MB'], 96) * 1024 * 1024,
} as const;
