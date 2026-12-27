import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    prefixes: Array<string>;
    routes: Array<{
      path: string;
      handler: (ctx: Record<string, unknown>) => Promise<void>;
    }>;
    reload: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
  } => ({
    prefixes: [],
    routes: [],
    reload: vi.fn(),
    translate: vi.fn((key: string): string => `T(${key})`)
  })
);

vi.mock('@koa/router', () => ({
  default: class MockRouter {
    public constructor(options: { prefix?: string } = {}) {
      mocks.prefixes.push(options.prefix ?? '');
    }

    public get(
      path: string,
      handler: (ctx: Record<string, unknown>) => Promise<void>
    ): this {
      mocks.routes.push({ path, handler });
      return this;
    }
  }
}));

vi.mock('../src/config', () => ({
  default: {
    reload: mocks.reload,
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

import localeRouter from '../src/router/api/locale';

describe('router/api/locale', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mocks.reload.mockReset();
    mocks.translate
      .mockReset()
      .mockImplementation((key: string): string => `T(${key})`);
  });

  it('registers GET / under the /locale prefix', (): void => {
    expect(localeRouter).toBeTruthy();
    expect(mocks.prefixes).toEqual(['/locale']);
    expect(mocks.routes).toHaveLength(1);
    expect(mocks.routes[0].path).toBe('/');
  });

  it('reloads config and returns translated locale strings', async (): Promise<void> => {
    const ctx: Record<string, unknown> = {};

    await mocks.routes[0].handler(ctx);

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('application/json');
    expect(mocks.reload).toHaveBeenCalledTimes(1);
    expect(JSON.parse(ctx.body as string)).toEqual({
      title: 'T(#30000)',
      globalSettings: 'T(#30001)',
      host: 'T(#30002)',
      port: 'T(#30003)',
      language: 'T(#30004)',
      identifier: 'T(#30005)',
      listenToEvents: 'T(#30006)',
      join: 'T(#30007)',
      follow: 'T(#30008)',
      share: 'T(#30009)',
      view: 'T(#30010)',
      online: 'T(#30011)',
      like: 'T(#30012)',
      danmaku: 'T(#30013)',
      gift: 'T(#30014)',
      bilibiliProfile: 'T(#30015)',
      'bili-roomid': 'T(#30016)',
      'bili-userid': 'T(#30017)',
      'bili-username': 'T(#30018)',
      'xbox-username': 'T(#30018)',
      resourcePack: 'T(#30019)',
      'cross-platform': 'T(#30020)',
      geyser: 'T(#30021)',
      floodgate: 'T(#30022)',
      'save-configuration': 'T(#30023)'
    });
    expect(mocks.translate).toHaveBeenCalledTimes(25);
    expect(
      mocks.translate.mock.calls.map((call: Array<unknown>): unknown => call[0])
    ).toEqual([
      '#30000',
      '#30001',
      '#30002',
      '#30003',
      '#30004',
      '#30005',
      '#30006',
      '#30007',
      '#30008',
      '#30009',
      '#30010',
      '#30011',
      '#30012',
      '#30013',
      '#30014',
      '#30015',
      '#30016',
      '#30017',
      '#30018',
      '#30018',
      '#30019',
      '#30020',
      '#30021',
      '#30022',
      '#30023'
    ]);
    expect(mocks.reload.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.translate.mock.invocationCallOrder[0]
    );
  });

  it('propagates config reload errors before building the response', async (): Promise<void> => {
    mocks.reload.mockImplementationOnce((): never => {
      throw new Error('reload failed');
    });
    const ctx: Record<string, unknown> = {};

    await expect(mocks.routes[0].handler(ctx)).rejects.toThrow('reload failed');

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('application/json');
    expect(ctx.body).toBeUndefined();
    expect(mocks.translate).not.toHaveBeenCalled();
  });
});
