/**
 * Image proxy: `/arte/<category>/<id>` serves an entry's artwork without the browser ever
 * learning the upstream address. The upstream URL is looked up from our own catalog (never
 * built from request input), so this cannot be abused as an open proxy.
 */
import { createHash } from 'node:crypto';
import { Router } from 'express';
import { isCategorySlug } from '../../app/core/categories';
import { catalogStore, describe } from '../catalog/store';
import { RESOURCE_BY_SLUG, isAllowedImageUrl } from '../catalog/upstream';
import { config } from '../config';
import { fromOwnPage, requireMediaSession } from '../security/guards';
import { perMinute } from '../security/rate-limit';

interface CachedImage {
  body: Buffer;
  type: string;
  etag: string;
}

const ID_PATTERN = /^[a-z0-9]{10,48}$/;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

/**
 * The real format, read from the file's magic bytes. Upstream mislabels some files
 * (JPEG sent as image/png), and anything that is not one of these raster formats is
 * refused, SVG included (it can carry scripts).
 */
function sniffImageType(body: Buffer): string | null {
  const ascii = (start: number, end: number) => body.toString('latin1', start, end);
  if (body.length < 12) return null;
  if (body[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) return 'image/jpeg';
  if (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(8, 12))) return 'image/avif';
  return null;
}

/** The upstream has no file for this entry (some records point to images that do not exist). */
class MissingImage extends Error {}

/** How long a missing image is remembered before asking the upstream again. */
const MISSING_TTL_MS = 60 * 60 * 1000;

/** Least-recently-used cache bounded by total bytes (Map keeps insertion order). */
class ImageCache {
  private readonly items = new Map<string, CachedImage>();
  private readonly inflight = new Map<string, Promise<CachedImage>>();
  private readonly missing = new Map<string, number>();
  private bytes = 0;

  constructor(private readonly maxBytes: number) {}

  get(url: string): Promise<CachedImage> {
    const missingSince = this.missing.get(url);
    if (missingSince !== undefined) {
      if (Date.now() - missingSince < MISSING_TTL_MS) return Promise.reject(new MissingImage(url));
      this.missing.delete(url);
    }
    const hit = this.items.get(url);
    if (hit) {
      this.items.delete(url);
      this.items.set(url, hit);
      return Promise.resolve(hit);
    }
    let pending = this.inflight.get(url);
    if (!pending) {
      pending = download(url)
        .then((image) => {
          this.store(url, image);
          return image;
        })
        .catch((error: unknown) => {
          // Bounded: URLs only ever come from the catalog, never from the request.
          if (error instanceof MissingImage) this.missing.set(url, Date.now());
          throw error;
        })
        .finally(() => this.inflight.delete(url));
      this.inflight.set(url, pending);
    }
    return pending;
  }

  private store(url: string, image: CachedImage): void {
    if (image.body.length > this.maxBytes) return;
    this.items.set(url, image);
    this.bytes += image.body.length;
    for (const [key, value] of this.items) {
      if (this.bytes <= this.maxBytes) break;
      this.items.delete(key);
      this.bytes -= value.body.length;
    }
  }
}

async function download(url: string): Promise<CachedImage> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: 'error' });
  if (response.status === 404 || response.status === 410) throw new MissingImage(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const declared = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!declared.startsWith('image/')) throw new Error(`Tipo no permitido: ${declared || 'desconocido'}`);
  if (Number(response.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES) throw new Error('Imagen demasiado grande');
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length > MAX_IMAGE_BYTES) throw new Error('Imagen demasiado grande');
  const type = sniffImageType(body);
  if (!type) throw new Error(`Formato de imagen no reconocido (declarado: ${declared})`);
  const etag = `"${createHash('sha1').update(body).digest('base64url').slice(0, 22)}"`;
  return { body, type, etag };
}

export function mediaRouter(): Router {
  const router = Router();
  const images = new ImageCache(config.mediaCacheBytes);
  router.use(perMinute(config.limits.media, 'empty'), fromOwnPage('image'), requireMediaSession);

  router.get('/:category/:id', async (req, res) => {
    const { category, id } = req.params;
    if (!isCategorySlug(category) || typeof id !== 'string' || !ID_PATTERN.test(id)) {
      res.status(404).end();
      return;
    }
    try {
      const entry = await catalogStore.byId(RESOURCE_BY_SLUG[category], id);
      if (!entry?.imageUrl || !isAllowedImageUrl(entry.imageUrl)) {
        res.status(404).end();
        return;
      }
      const image = await images.get(entry.imageUrl);
      res.setHeader('Cache-Control', 'private, max-age=604800, immutable');
      res.setHeader('ETag', image.etag);
      if (req.get('if-none-match') === image.etag) {
        res.status(304).end();
        return;
      }
      res.setHeader('Content-Type', image.type);
      res.setHeader('Content-Length', String(image.body.length));
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('X-Robots-Tag', 'noindex');
      res.end(image.body);
    } catch (error) {
      if (error instanceof MissingImage) {
        // The page shows the category emblem instead.
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.status(404).end();
        return;
      }
      console.warn(`[media] ${category}/${id}:`, describe(error));
      res.status(502).end();
    }
  });

  router.use((_req, res) => {
    res.status(404).end();
  });
  return router;
}
