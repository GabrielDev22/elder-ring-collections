/**
 * Security headers (helmet) with a strict, nonce-based Content-Security-Policy.
 *
 * The key directive for this project is `connect-src 'self'`: JavaScript running on our
 * pages, including whatever someone types in the F12 console, can only talk to our own
 * server. A `fetch()` to the upstream Elden Ring API from our page is refused by the browser.
 */
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { RequestHandler, Response } from 'express';
import helmet from 'helmet';

export const cspNonce: RequestHandler = (_req, res, next) => {
  res.locals['cspNonce'] = randomBytes(16).toString('base64');
  next();
};

const nonceSource = (_req: IncomingMessage, res: ServerResponse) =>
  `'nonce-${(res as Response).locals['cspNonce'] as string}'`;

function build(secure: boolean): RequestHandler {
  const directives: Record<string, Iterable<string | typeof nonceSource>> = {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", nonceSource],
    scriptSrcAttr: ["'none'"],
    styleSrc: ["'self'", nonceSource],
    // Angular renders [style.--x] bindings as style="" attributes.
    styleSrcAttr: ["'unsafe-inline'"],
    imgSrc: ["'self'", 'data:'],
    fontSrc: ["'self'"],
    connectSrc: ["'self'"],
    mediaSrc: ["'none'"],
    objectSrc: ["'none'"],
    frameSrc: ["'none'"],
    workerSrc: ["'self'"],
    manifestSrc: ["'self'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
  };
  if (secure) directives['upgradeInsecureRequests'] = [];

  return helmet({
    contentSecurityPolicy: { useDefaults: false, directives },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    // Other sites cannot embed our /arte images or read our responses.
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'same-origin' },
    strictTransportSecurity: secure ? { maxAge: 31_536_000, includeSubDomains: true } : false,
    xFrameOptions: { action: 'deny' },
  }) as RequestHandler;
}

const PERMISSIONS_POLICY = [
  'accelerometer=()',
  'camera=()',
  'geolocation=()',
  'gyroscope=()',
  'magnetometer=()',
  'microphone=()',
  'payment=()',
  'usb=()',
].join(', ');

export function securityHeaders(): RequestHandler {
  const overHttps = build(true);
  const overHttp = build(false);
  return (req, res, next) => {
    res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
    (req.secure ? overHttps : overHttp)(req, res, next);
  };
}
