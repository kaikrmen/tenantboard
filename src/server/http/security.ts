import type { FastifyHelmetOptions } from '@fastify/helmet';
import type { FastifyRequest } from 'fastify';
import { AppError, forbidden, unauthorized } from '../errors.js';
import { csrfTokenFor, safeEqual } from '../tokens.js';

/** Also sent by the Vercel CDN for static files. A test keeps vercel.json equal to this. */
export const contentSecurityPolicy = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'font-src': ["'self'"],
  'img-src': ["'self'"],
  'connect-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
};

export const helmetOptions: FastifyHelmetOptions = {
  contentSecurityPolicy: { useDefaults: false, directives: contentSecurityPolicy },
  referrerPolicy: { policy: 'no-referrer' },
  xFrameOptions: { action: 'deny' },
};

const isRead = (request: FastifyRequest) => request.method === 'GET' || request.method === 'HEAD';

/**
 * Browsers label every request with where it came from and pages cannot forge the label.
 * Clients that are not browsers do not send it, and they hold no cookie to abuse.
 */
export async function rejectCrossSiteWrites(request: FastifyRequest): Promise<void> {
  const site = request.headers['sec-fetch-site'];
  if (!isRead(request) && site !== undefined && site !== 'same-origin') {
    throw forbidden('Requests from other sites are not accepted.');
  }
}

/** The token is derived from the httpOnly session cookie, so only our own page can learn it. */
export function requireCsrfToken(request: FastifyRequest, sessionToken: string): void {
  if (isRead(request)) return;
  const received = request.headers['x-csrf-token'];
  if (typeof received !== 'string' || !safeEqual(received, csrfTokenFor(sessionToken))) {
    throw new AppError(403, 'csrf', 'The CSRF token is missing or wrong. Reload the page.');
  }
}

export function bearerToken(request: FastifyRequest): string | undefined {
  return /^Bearer (\S+)$/.exec(request.headers.authorization ?? '')?.[1];
}

export function requireCronSecret(request: FastifyRequest, secret: string | undefined): void {
  const received = bearerToken(request);
  if (!secret || !received || !safeEqual(received, secret)) throw unauthorized();
}
