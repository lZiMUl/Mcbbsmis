import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    routerOptions: unknown;
    routerUses: Array<unknown>;
    routerRoutes: ReturnType<typeof vi.fn>;
    routerAllowedMethods: ReturnType<typeof vi.fn>;
    api: Record<
      string,
      {
        routes: ReturnType<typeof vi.fn>;
        allowedMethods: ReturnType<typeof vi.fn>;
      }
    >;
  } => {
    const createApi = (
      name: string
    ): {
      routes: ReturnType<typeof vi.fn>;
      allowedMethods: ReturnType<typeof vi.fn>;
    } => ({
      routes: vi.fn((): string => `${name}:routes`),
      allowedMethods: vi.fn((): string => `${name}:allowed`)
    });

    return {
      routerOptions: undefined,
      routerUses: [],
      routerRoutes: vi.fn((): string => 'router:routes'),
      routerAllowedMethods: vi.fn((): string => 'router:allowed'),
      api: {
        config: createApi('config'),
        language: createApi('language'),
        save: createApi('save'),
        locale: createApi('locale')
      }
    };
  }
);

vi.mock('@koa/router', () => ({
  default: class MockRouter {
    public constructor(options: unknown) {
      mocks.routerOptions = options;
    }

    public use(middleware: unknown): this {
      mocks.routerUses.push(middleware);
      return this;
    }

    public routes(): string {
      return mocks.routerRoutes();
    }

    public allowedMethods(): string {
      return mocks.routerAllowedMethods();
    }
  }
}));

vi.mock('../src/router/api/config', () => ({
  default: mocks.api.config
}));

vi.mock('../src/router/api/language', () => ({
  default: mocks.api.language
}));

vi.mock('../src/router/api/save', () => ({
  default: mocks.api.save
}));

vi.mock('../src/router/api/locale', () => ({
  default: mocks.api.locale
}));

import mountRouters from '../src/router/mountRouters';

function createWebService(): {
  use: ReturnType<typeof vi.fn>;
} {
  const webService: {
    use: ReturnType<typeof vi.fn>;
  } = {
    use: vi.fn()
  };
  webService.use.mockReturnValue(webService);
  return webService;
}

describe('mountRouters', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mocks.routerUses.length = 0;
  });

  it('creates an /api router and mounts config, language, save and locale routers', (): void => {
    const webService = createWebService();

    expect(mountRouters(webService as never)).toBeUndefined();

    expect(mocks.routerOptions).toEqual({ prefix: '/api' });
    expect(mocks.routerUses).toEqual([
      'config:routes',
      'config:allowed',
      'language:routes',
      'language:allowed',
      'save:routes',
      'save:allowed',
      'locale:routes',
      'locale:allowed'
    ]);

    expect(mocks.api.config.routes).toHaveBeenCalledTimes(1);
    expect(mocks.api.config.allowedMethods).toHaveBeenCalledTimes(1);
    expect(mocks.api.language.routes).toHaveBeenCalledTimes(1);
    expect(mocks.api.language.allowedMethods).toHaveBeenCalledTimes(1);
    expect(mocks.api.save.routes).toHaveBeenCalledTimes(1);
    expect(mocks.api.save.allowedMethods).toHaveBeenCalledTimes(1);
    expect(mocks.api.locale.routes).toHaveBeenCalledTimes(1);
    expect(mocks.api.locale.allowedMethods).toHaveBeenCalledTimes(1);

    expect(mocks.routerRoutes).toHaveBeenCalledTimes(1);
    expect(mocks.routerAllowedMethods).toHaveBeenCalledTimes(1);
    expect(webService.use.mock.calls).toEqual([
      ['router:routes'],
      ['router:allowed']
    ]);
  });

  it('keeps the shared /api router when mounting on another application', (): void => {
    const firstApp = createWebService();
    const secondApp = createWebService();

    mountRouters(firstApp as never);
    mountRouters(secondApp as never);

    expect(mocks.routerUses).toHaveLength(16);
    expect(mocks.routerUses.slice(0, 8)).toEqual([
      'config:routes',
      'config:allowed',
      'language:routes',
      'language:allowed',
      'save:routes',
      'save:allowed',
      'locale:routes',
      'locale:allowed'
    ]);
    expect(mocks.routerUses.slice(8)).toEqual(mocks.routerUses.slice(0, 8));
    expect(firstApp.use.mock.calls).toEqual([
      ['router:routes'],
      ['router:allowed']
    ]);
    expect(secondApp.use.mock.calls).toEqual([
      ['router:routes'],
      ['router:allowed']
    ]);
  });
});
