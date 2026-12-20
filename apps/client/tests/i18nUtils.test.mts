import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    instance: {
      use: ReturnType<typeof vi.fn>;
      init: ReturnType<typeof vi.fn>;
    };
    createInstance: ReturnType<typeof vi.fn>;
    initReactI18next: { type: string; init: ReturnType<typeof vi.fn> };
  } => {
    const instance: {
      use: ReturnType<typeof vi.fn>;
      init: ReturnType<typeof vi.fn>;
    } = {
      use: vi.fn(),
      init: vi.fn().mockResolvedValue(undefined)
    };
    instance.use.mockReturnValue(instance);

    return {
      instance,
      createInstance: vi.fn(() => instance),
      initReactI18next: { type: '3rdParty', init: vi.fn() }
    };
  }
);

vi.mock(
  'i18next',
  (): { default: { createInstance: typeof mocks.createInstance } } => ({
    default: {
      createInstance: mocks.createInstance
    }
  })
);

vi.mock(
  'react-i18next',
  (): { initReactI18next: typeof mocks.initReactI18next } => ({
    initReactI18next: mocks.initReactI18next
  })
);

describe('I18nUtils', (): void => {
  it('should create and initialize an isolated i18next instance with the default options', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/I18nUtils') =
      await import('../src/utils/I18nUtils');

    expect(i18nModule.default).toBe(mocks.instance);
    expect(mocks.createInstance).toHaveBeenCalledTimes(1);
    expect(mocks.createInstance).toHaveBeenCalledWith();
    expect(mocks.instance.use).toHaveBeenCalledTimes(1);
    expect(mocks.instance.use).toHaveBeenCalledWith(mocks.initReactI18next);
    expect(mocks.instance.init).toHaveBeenCalledTimes(1);
    expect(mocks.instance.init).toHaveBeenCalledWith({
      lng: 'en_US',
      fallbackLng: 'en_US',
      resources: {},
      keySeparator: false,
      nsSeparator: false,
      interpolation: { escapeValue: false },
      initAsync: false,
      react: { useSuspense: false }
    });
    expect(mocks.instance.use.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.instance.init.mock.invocationCallOrder[0] as number
    );
  });
});
