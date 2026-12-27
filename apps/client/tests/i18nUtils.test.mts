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
      init: vi.fn().mockResolvedValue(void 0)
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
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await import('../src/utils/i18nUtils');

    expect(i18nModule.default).toBe(mocks.instance);
    expect(mocks.createInstance).toHaveBeenCalledTimes(1);
    expect(mocks.createInstance).toHaveBeenCalledWith();
    expect(mocks.instance.use).toHaveBeenCalledTimes(1);
    expect(mocks.instance.use).toHaveBeenCalledWith(mocks.initReactI18next);
    expect(mocks.instance.init).toHaveBeenCalledTimes(1);
    expect(mocks.instance.init).toHaveBeenCalledWith({
      lng: 'en_US',
      fallbackLng: 'en_US',
      resources: {
        en_US: {
          translation: {
            title: 'Control Panel',
            globalSettings: 'Global Settings',
            host: 'Host',
            port: 'Port',
            language: 'Language',
            identifier: 'Command Identifier',
            listenToEvents: 'Listen Events',
            join: 'Enter',
            follow: 'Follow',
            share: 'Share',
            view: 'Watch',
            online: 'Online',
            like: 'Like',
            danmaku: 'Danmaku',
            gift: 'Gift',
            bilibiliProfile: 'Profile',
            'bili-roomid': 'Room Number',
            'bili-userid': 'User ID',
            'bili-username': 'Username',
            'xbox-username': 'Xbox Username',
            resourcePack: 'Resource Pack Support',
            'cross-platform': 'Cross-Platform',
            geyser: 'Geyser',
            floodgate: 'Floodgate',
            'save-configuration': 'Save Configuration',
            '#100': 'Mcbbsmis client server starting...',
            '#101': 'Mcbbsmis client request error',
            '#102': 'Error loading config',
            '#103': 'Error loading locale',
            '#104': 'Error applying locale',
            '#105': 'Failed to save configuration',
            '#106': 'Error saving configuration'
          }
        }
      },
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

  it('should translate the built-in en_US fallback strings without a server locale', async (): Promise<void> => {
    vi.resetModules();
    vi.doUnmock('i18next');
    vi.doUnmock('react-i18next');

    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await import('../src/utils/i18nUtils');

    expect(i18nModule.default.t('title')).toBe('Control Panel');
    expect(i18nModule.default.t('globalSettings')).toBe('Global Settings');
    expect(i18nModule.default.t('host')).toBe('Host');
    expect(i18nModule.default.t('bili-roomid')).toBe('Room Number');
    expect(i18nModule.default.t('xbox-username')).toBe('Xbox Username');
    expect(i18nModule.default.t('save-configuration')).toBe(
      'Save Configuration'
    );
    expect(i18nModule.default.t('#100')).toBe(
      'Mcbbsmis client server starting...'
    );
    expect(i18nModule.default.t('#101')).toBe('Mcbbsmis client request error');
  });
});
