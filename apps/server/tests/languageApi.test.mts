import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ELanguage } from '../src/enums/ELanguage';

const mocks = vi.hoisted(
  (): {
    prefixes: Array<string>;
    routes: Array<{
      path: string;
      handler: (ctx: Record<string, unknown>) => Promise<void>;
    }>;
  } => ({
    prefixes: [],
    routes: []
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

import languageRouter from '../src/router/api/language';

describe('router/api/language', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
  });

  it('registers GET / under the /language prefix', (): void => {
    expect(languageRouter).toBeTruthy();
    expect(mocks.prefixes).toEqual(['/language']);
    expect(mocks.routes).toHaveLength(1);
    expect(mocks.routes[0].path).toBe('/');
  });

  it('returns all supported languages as a JSON string', async (): Promise<void> => {
    const ctx: Record<string, unknown> = {};

    await mocks.routes[0].handler(ctx);

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('application/json');
    const languages: Array<{ code: string; name: string }> = JSON.parse(
      ctx.body as string
    ) as Array<{ code: string; name: string }>;
    expect(languages).toEqual([
      { code: ELanguage.EN_US, name: 'English' },
      { code: ELanguage.RU_RU, name: 'русский язык' },
      { code: ELanguage.ZH_CN, name: '简体中文' },
      { code: ELanguage.ZH_TW, name: '繁體中文' },
      { code: ELanguage.JA_JP, name: '日本語' },
      { code: ELanguage.FR_FR, name: 'Français' },
      { code: ELanguage.DE_DE, name: 'Deutsch' }
    ]);
    expect(languages.map((language): string => language.code)).toEqual([
      'en_US',
      'ru_RU',
      'zh_CN',
      'zh_TW',
      'ja_JP',
      'fr_FR',
      'de_DE'
    ]);
  });
});
