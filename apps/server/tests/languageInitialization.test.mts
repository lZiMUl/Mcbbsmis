import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { configFilePath: string } => ({
  configFilePath: '/tmp/mcbbsmis-language-initialization.toml'
}));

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
    },
    get getProfilePath(): string {
      return mocks.configFilePath;
    }
  }
}));

vi.mock('../src/utils/init', () => ({
  default: vi.fn()
}));

vi.mock('../src/utils/profileManager', () => ({
  default: {
    create: (): {
      getLastUsed: string;
      getFilePathById: (id: string) => string;
    } => ({
      getLastUsed: 'test-profile',
      getFilePathById: (): string => mocks.configFilePath
    })
  }
}));

describe('language module initialization', (): void => {
  it('imports without reading Config static paths during module evaluation', async (): Promise<void> => {
    const module: typeof import('../src/utils/language') =
      await import('../src/utils/language');

    expect(module.default).toBeDefined();
  });
});
