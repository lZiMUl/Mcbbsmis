import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const registerWebMiddleware = vi.fn();
  const instances: Array<{ use: ReturnType<typeof vi.fn> }> = [];

  class MockKoa {
    public readonly use = vi.fn();

    public constructor() {
      instances.push(this);
    }
  }

  return { registerWebMiddleware, instances, MockKoa };
});

vi.mock('koa', () => ({ default: mocks.MockKoa }));
vi.mock('../src/service/web/webMiddleware', () => ({
  registerWebMiddleware: mocks.registerWebMiddleware
}));

import { createWebService } from '../src/service/web/createWebService';

describe('createWebService', (): void => {
  beforeEach((): void => {
    mocks.registerWebMiddleware.mockReset();
    mocks.instances.length = 0;
  });

  it('creates a koa application and registers middleware on it', (): void => {
    const app: unknown = createWebService();

    expect(mocks.instances).toHaveLength(1);
    expect(app).toBe(mocks.instances[0]);
    expect(mocks.registerWebMiddleware).toHaveBeenCalledWith(app);
  });

  it('creates a fresh application on every call', (): void => {
    const first: unknown = createWebService();
    const second: unknown = createWebService();

    expect(first).not.toBe(second);
    expect(mocks.instances).toHaveLength(2);
    expect(mocks.registerWebMiddleware).toHaveBeenCalledTimes(2);
  });
});
