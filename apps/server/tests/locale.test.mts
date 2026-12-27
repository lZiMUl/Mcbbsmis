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
    translateIn: ReturnType<typeof vi.fn>;
  } => ({
    prefixes: [],
    routes: [],
    reload: vi.fn(),
    translate: vi.fn((key: string): string => `T(${key})`),
    translateIn: vi.fn(
      (language: string, key: string): string => `T(${language}:${key})`
    )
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
      translate: mocks.translate,
      translateIn: mocks.translateIn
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
    mocks.translateIn
      .mockReset()
      .mockImplementation(
        (language: string, key: string): string => `T(${language}:${key})`
      );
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
      'xbox-username': 'T(#30024)',
      resourcePack: 'T(#30019)',
      'cross-platform': 'T(#30020)',
      geyser: 'T(#30021)',
      floodgate: 'T(#30022)',
      'save-configuration': 'T(#30023)',
      '#100': 'T(#100)',
      '#101': 'T(#101)',
      '#102': 'T(#102)',
      '#103': 'T(#103)',
      '#104': 'T(#104)',
      '#105': 'T(#105)',
      '#106': 'T(#106)'
    });
    expect(mocks.translate).toHaveBeenCalledTimes(32);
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
      '#30024',
      '#30019',
      '#30020',
      '#30021',
      '#30022',
      '#30023',
      '#100',
      '#101',
      '#102',
      '#103',
      '#104',
      '#105',
      '#106'
    ]);
    expect(mocks.reload.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.translate.mock.invocationCallOrder[0]
    );
  });

  it('returns translations for a requested valid language without switching the configured language', async (): Promise<void> => {
    const ctx: Record<string, unknown> = { query: { language: 'zh_CN' } };

    await mocks.routes[0].handler(ctx);

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('application/json');
    expect(mocks.reload).toHaveBeenCalledTimes(1);
    expect(mocks.translate).not.toHaveBeenCalled();
    expect(mocks.translateIn).toHaveBeenCalledTimes(32);
    expect(
      mocks.translateIn.mock.calls.map(
        (call: Array<unknown>): unknown => call[0]
      )
    ).toEqual(new Array(32).fill('zh_CN'));
    expect(JSON.parse(ctx.body as string)).toEqual({
      title: 'T(zh_CN:#30000)',
      globalSettings: 'T(zh_CN:#30001)',
      host: 'T(zh_CN:#30002)',
      port: 'T(zh_CN:#30003)',
      language: 'T(zh_CN:#30004)',
      identifier: 'T(zh_CN:#30005)',
      listenToEvents: 'T(zh_CN:#30006)',
      join: 'T(zh_CN:#30007)',
      follow: 'T(zh_CN:#30008)',
      share: 'T(zh_CN:#30009)',
      view: 'T(zh_CN:#30010)',
      online: 'T(zh_CN:#30011)',
      like: 'T(zh_CN:#30012)',
      danmaku: 'T(zh_CN:#30013)',
      gift: 'T(zh_CN:#30014)',
      bilibiliProfile: 'T(zh_CN:#30015)',
      'bili-roomid': 'T(zh_CN:#30016)',
      'bili-userid': 'T(zh_CN:#30017)',
      'bili-username': 'T(zh_CN:#30018)',
      'xbox-username': 'T(zh_CN:#30024)',
      resourcePack: 'T(zh_CN:#30019)',
      'cross-platform': 'T(zh_CN:#30020)',
      geyser: 'T(zh_CN:#30021)',
      floodgate: 'T(zh_CN:#30022)',
      'save-configuration': 'T(zh_CN:#30023)',
      '#100': 'T(zh_CN:#100)',
      '#101': 'T(zh_CN:#101)',
      '#102': 'T(zh_CN:#102)',
      '#103': 'T(zh_CN:#103)',
      '#104': 'T(zh_CN:#104)',
      '#105': 'T(zh_CN:#105)',
      '#106': 'T(zh_CN:#106)'
    });
  });

  it('falls back to the configured language when the requested language is invalid', async (): Promise<void> => {
    const ctx: Record<string, unknown> = { query: { language: 'xx_XX' } };

    await mocks.routes[0].handler(ctx);

    expect(mocks.translateIn).not.toHaveBeenCalled();
    expect(mocks.translate).toHaveBeenCalledTimes(32);
    expect(JSON.parse(ctx.body as string).title).toBe('T(#30000)');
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
