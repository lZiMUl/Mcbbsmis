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

describe('registerWebMiddleware', (): void => {
  beforeEach((): void => {
    mocks.bodyParser.mockClear();
    mocks.mountRouters.mockClear();
  });

  it('installs the body parser middleware before mounting routers', (): void => {
    const app = { use: vi.fn() };

    registerWebMiddleware(app as never);

    expect(mocks.bodyParser).toHaveBeenCalledTimes(1);
    expect(app.use).toHaveBeenCalledWith(mocks.middleware);
    expect(mocks.mountRouters).toHaveBeenCalledWith(app);
  });

  it('registers the middleware once per application', (): void => {
    const app = { use: vi.fn() };

    registerWebMiddleware(app as never);

    expect(app.use).toHaveBeenCalledTimes(1);
    expect(mocks.mountRouters).toHaveBeenCalledTimes(1);
  });
});
