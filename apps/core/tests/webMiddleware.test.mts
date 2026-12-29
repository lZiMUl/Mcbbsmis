import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const middleware = vi.fn();
  const bodyParser = vi.fn(() => middleware);
  const mountRouters = vi.fn();

  return { middleware, bodyParser, mountRouters };
});

vi.mock('koa', () => ({ default: class MockKoa {} }));
vi.mock('@koa/bodyparser', () => ({ bodyParser: mocks.bodyParser }));
vi.mock('../src/router/mountRouters', () => ({
  default: mocks.mountRouters
}));

import { registerWebMiddleware } from '../src/service/web/webMiddleware';

interface IContextLike {
  method: string;
  get: (name: string) => string;
  status?: number;
  type?: string;
  body?: string;
}

type TMiddleware = (
  ctx: IContextLike,
  next: () => Promise<void>
) => Promise<void>;

function createContext(headers: Record<string, string> = {}): IContextLike {
  return {
    method: 'GET',
    get: (name: string): string => headers[name.toLowerCase()] ?? ''
  };
}

describe('registerWebMiddleware', (): void => {
  beforeEach((): void => {
    mocks.bodyParser.mockClear();
    mocks.mountRouters.mockClear();
  });

  function captureApp(): {
    use: ReturnType<typeof vi.fn>;
    middlewares: Array<TMiddleware>;
  } {
    const middlewares: Array<TMiddleware> = [];
    const app = {
      use: vi.fn((middleware: unknown): void => {
        middlewares.push(middleware as TMiddleware);
      })
    };
    registerWebMiddleware(app as never);
    return { use: app.use, middlewares };
  }

  it('installs the body parser middleware before mounting routers', (): void => {
    const app = { use: vi.fn() };

    registerWebMiddleware(app as never);

    expect(mocks.bodyParser).toHaveBeenCalledTimes(1);
    expect(app.use).toHaveBeenCalledWith(mocks.middleware);
    expect(mocks.mountRouters).toHaveBeenCalledWith(app);
  });

  it('registers the middleware once per application', (): void => {
    const { use, middlewares } = captureApp();

    expect(use).toHaveBeenCalledTimes(3);
    expect(middlewares).toHaveLength(3);
    expect(mocks.mountRouters).toHaveBeenCalledTimes(1);
  });

  it('rejects non-loopback host headers with 403', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({ host: 'example.com:5701' });
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[1](ctx, next);

    expect(ctx.status).toBe(403);
    expect(ctx.type).toBe('application/json');
    expect(JSON.parse(ctx.body as string)).toEqual({
      error: 'Forbidden origin.'
    });
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    'http://evil.example:3000',
    'https://127.0.0.1.evil.example',
    'null',
    'not-a-url'
  ])(
    'rejects cross-origin request with Origin %s',
    async (origin: string): Promise<void> => {
      const { middlewares } = captureApp();
      const ctx: IContextLike = createContext({
        host: '127.0.0.1:5701',
        origin,
        method: 'POST'
      });
      const next: ReturnType<typeof vi.fn> = vi.fn();

      await middlewares[1](ctx, next);

      expect(ctx.status).toBe(403);
      expect(next).not.toHaveBeenCalled();
    }
  );

  it('rejects cross-origin POST with a spoofed Referer', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({
      host: '127.0.0.1:5701',
      referer: 'http://evil.example/page',
      method: 'POST'
    });
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[1](ctx, next);

    expect(ctx.status).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects cross-site POST even without Origin or Referer', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({
      host: '127.0.0.1:5701',
      method: 'POST'
    });
    function guardedGet(name: string): string {
      return name.toLowerCase() === 'sec-fetch-site' ? 'cross-site' : '';
    }
    const guarded: IContextLike = {
      ...ctx,
      method: 'POST',
      get: guardedGet
    };
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[2](guarded, next);

    expect(guarded.status).toBe(403);
    expect(guarded.type).toBe('application/json');
    expect(JSON.parse(guarded.body as string)).toEqual({
      error: 'CSRF check failed.'
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('allows same-origin POST from the local panel server', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({
      host: '127.0.0.1:5701',
      origin: 'http://127.0.0.1:3000',
      method: 'POST'
    });
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[1](ctx, next);
    await middlewares[2](ctx, next);

    expect(ctx.status).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('allows same-origin proxied POST from the panel on a LAN host', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({
      host: '127.0.0.1:5701',
      origin: 'http://192.168.1.10:3000',
      'x-forwarded-host': '192.168.1.10:3000',
      method: 'POST'
    });
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[1](ctx, next);

    expect(ctx.status).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('rejects proxied POST whose Origin does not match x-forwarded-host', async (): Promise<void> => {
    const { middlewares } = captureApp();
    const ctx: IContextLike = createContext({
      host: '127.0.0.1:5701',
      origin: 'http://evil.example:3000',
      'x-forwarded-host': '192.168.1.10:3000',
      method: 'POST'
    });
    const next: ReturnType<typeof vi.fn> = vi.fn();

    await middlewares[1](ctx, next);

    expect(ctx.status).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });
});
