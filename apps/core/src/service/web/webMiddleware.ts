import Koa from 'koa';
import { bodyParser } from '@koa/bodyparser';
import { isIP } from 'node:net';

import mountRouters from '../../router/mountRouters';

function parseHost(host: string | undefined): string | null {
  if (!host) {
    return null;
  }
  const trimmed: string = host.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('[')) {
    const end: number = trimmed.indexOf(']');
    return end > 1 ? trimmed.slice(1, end).toLowerCase() : null;
  }
  if (isIP(trimmed)) {
    return trimmed.toLowerCase();
  }
  const colon: number = trimmed.lastIndexOf(':');
  return colon > 0
    ? trimmed.slice(0, colon).toLowerCase()
    : trimmed.toLowerCase();
}

function isLoopback(host: string): boolean {
  return host === '127.0.0.1' || host === '::1' || host === 'localhost';
}

function isSameOriginHost(
  candidate: string | null,
  serverHost: string
): boolean {
  return (
    candidate !== null &&
    (candidate === serverHost ||
      (isLoopback(candidate) && isLoopback(serverHost)))
  );
}

function isAllowedOriginHost(
  candidate: string | null,
  serverHost: string,
  forwardedHost: string | null
): boolean {
  return (
    isSameOriginHost(candidate, serverHost) ||
    (forwardedHost !== null && candidate === forwardedHost)
  );
}

function parseForwardedHost(ctx: Koa.Context): string | null {
  const forwarded: string = ctx.get('x-forwarded-host');
  if (!forwarded) {
    return null;
  }
  const first: string = forwarded.split(',')[0];
  return parseHost(first);
}

function isAllowedOrigin(ctx: Koa.Context): boolean {
  const hostHeader: string | undefined = ctx.get('host');
  const serverHost: string | null = parseHost(hostHeader);
  if (!serverHost || !isLoopback(serverHost)) {
    return false;
  }
  const forwardedHost: string | null = parseForwardedHost(ctx);

  const origin: string = ctx.get('origin');
  if (origin) {
    try {
      const parsed: URL = new URL(origin);
      const originHost: string | null = parseHost(parsed.host);
      if (
        !isAllowedOriginHost(originHost, serverHost, forwardedHost) ||
        !(parsed.protocol === 'http:' || parsed.protocol === 'https:')
      ) {
        return false;
      }
    } catch {
      return false;
    }
  } else {
    const referer: string = ctx.get('referer');
    if (referer) {
      try {
        const parsed: URL = new URL(referer);
        const refererHost: string | null = parseHost(parsed.host);
        if (
          !isAllowedOriginHost(refererHost, serverHost, forwardedHost) ||
          !(parsed.protocol === 'http:' || parsed.protocol === 'https:')
        ) {
          return false;
        }
      } catch {
        return false;
      }
    }
  }

  return true;
}

export function registerWebMiddleware(
  app: Koa<Koa.DefaultState, Koa.DefaultContext>
): void {
  async function originGuard(
    ctx: Koa.Context,
    next: () => Promise<void>
  ): Promise<void> {
    if (!isAllowedOrigin(ctx)) {
      ctx.status = 403;
      ctx.type = 'application/json';
      ctx.body = JSON.stringify({ error: 'Forbidden origin.' });
      return;
    }
    await next();
  }
  async function csrfGuard(
    ctx: Koa.Context,
    next: () => Promise<void>
  ): Promise<void> {
    if (
      ctx.method === 'GET' ||
      ctx.method === 'HEAD' ||
      ctx.method === 'OPTIONS'
    ) {
      await next();
      return;
    }
    if (ctx.method !== 'POST') {
      ctx.status = 405;
      ctx.type = 'application/json';
      ctx.body = JSON.stringify({ error: 'Method not allowed.' });
      return;
    }
    const secFetchSite: string = ctx.get('sec-fetch-site');
    if (
      secFetchSite &&
      secFetchSite !== 'same-origin' &&
      secFetchSite !== 'none'
    ) {
      ctx.status = 403;
      ctx.type = 'application/json';
      ctx.body = JSON.stringify({ error: 'CSRF check failed.' });
      return;
    }
    await next();
  }

  app.use(bodyParser());
  app.use(originGuard);
  app.use(csrfGuard);
  mountRouters(app);
}
