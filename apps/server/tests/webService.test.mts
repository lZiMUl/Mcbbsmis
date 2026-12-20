import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const app = { use: vi.fn() };
  const createWebService = vi.fn(() => app);

  return { app, createWebService };
});

vi.mock('../src/service/web/createWebService', () => ({
  createWebService: mocks.createWebService
}));

import webService from '../src/service/webService';

describe('webService', (): void => {
  it('exposes the koa application created at import time', (): void => {
    expect(webService).toBe(mocks.app);
    expect(typeof (webService as { use?: unknown }).use).toBe('function');
  });
});
