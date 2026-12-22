import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    indexLoaded: boolean;
  } => ({
    indexLoaded: false
  })
);

vi.mock('../src/index', () => {
  mocks.indexLoaded = true;
  return { default: vi.fn() };
});

vi.mock('../src/config', () => ({
  default: {
    get CONFIG_ROOT_PATH(): string {
      throw new Error(
        'Config.CONFIG_ROOT_PATH must not be read during module evaluation'
      );
    },
    get PROFILES_DIR_PATH(): string {
      throw new Error(
        'Config.PROFILES_DIR_PATH must not be read during module evaluation'
      );
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  }
}));

vi.mock('../src/utils/options', () => ({
  default: vi.fn()
}));

vi.mock('../src/utils/profileManager', () => ({
  default: {
    create: vi.fn()
  }
}));

describe('configuration initialization chain', (): void => {
  it('imports init and profile without loading index or reading Config path statics', async (): Promise<void> => {
    const initModule: typeof import('../src/utils/init') =
      await import('../src/utils/init');
    const profileModule: typeof import('../src/utils/profile') =
      await import('../src/utils/profile');
    const appModule: typeof import('../src/app') = await import('../src/app');

    expect(initModule.default).toBeTypeOf('function');
    expect(profileModule.default).toBeTypeOf('function');
    expect(appModule.default).toBeTypeOf('function');
    expect(mocks.indexLoaded).toBe(false);
  });
});
