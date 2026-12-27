import { beforeEach, describe, expect, it, vi } from 'vitest';

const FALLBACK_UI_KEYS: Array<string> = [
  'title',
  'globalSettings',
  'host',
  'port',
  'language',
  'identifier',
  'listenToEvents',
  'join',
  'follow',
  'share',
  'view',
  'online',
  'like',
  'danmaku',
  'gift',
  'bilibiliProfile',
  'bili-roomid',
  'bili-userid',
  'bili-username',
  'xbox-username',
  'resourcePack',
  'cross-platform',
  'geyser',
  'floodgate',
  'save-configuration'
];

async function loadI18nUtils(): Promise<
  typeof import('../src/utils/i18nUtils')
> {
  vi.resetModules();
  return import('../src/utils/i18nUtils');
}

describe('I18nUtils', (): void => {
  beforeEach((): void => {
    vi.resetModules();
  });

  it('should provide en_US fallback strings without a server locale', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    expect(I18nUtils.getLanguage()).toBe('en_US');
    for (const key of FALLBACK_UI_KEYS) {
      expect(I18nUtils.t(key)).not.toBe(key);
      expect(I18nUtils.t(key).length).toBeGreaterThan(0);
    }
    expect(I18nUtils.t('title')).toBe('Control Panel');
    expect(I18nUtils.t('globalSettings')).toBe('Global Settings');
    expect(I18nUtils.t('host')).toBe('Host');
    expect(I18nUtils.t('bili-roomid')).toBe('Room Number');
    expect(I18nUtils.t('xbox-username')).toBe('Xbox Username');
    expect(I18nUtils.t('cross-platform')).toBe('Cross-Platform');
    expect(I18nUtils.t('save-configuration')).toBe('Save Configuration');
    expect(I18nUtils.t('#100')).toBe('Mcbbsmis client server starting...');
    expect(I18nUtils.t('#101')).toBe('Mcbbsmis client request error');
    expect(I18nUtils.t('#102')).toBe('Error loading config');
    expect(I18nUtils.t('#103')).toBe('Error loading locale');
    expect(I18nUtils.t('#104')).toBe('Error applying locale');
    expect(I18nUtils.t('#105')).toBe('Failed to save configuration');
    expect(I18nUtils.t('#106')).toBe('Error saving configuration');
  });

  it('should return the key itself when no translation exists', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();

    expect(i18nModule.default.t('unknown-key')).toBe('unknown-key');
    expect(i18nModule.default.t('#999')).toBe('#999');
  });

  it('should apply server locale data and override fallback strings', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;
    const messages: Record<string, string> = {
      title: '控制面板',
      save: 'Save',
      '#100': '启动中...'
    };

    I18nUtils.applyLanguage('zh_CN', messages);

    expect(I18nUtils.getLanguage()).toBe('zh_CN');
    expect(I18nUtils.t('title')).toBe('控制面板');
    expect(I18nUtils.t('#100')).toBe('启动中...');
    expect(I18nUtils.t('save')).toBe('Save');
  });

  it('should fall back to en_US defaults then the key for missing server entries', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    I18nUtils.applyLanguage('zh_CN', { title: '控制面板' });

    expect(I18nUtils.t('host')).toBe('Host');
    expect(I18nUtils.t('#106')).toBe('Error saving configuration');
    expect(I18nUtils.t('missing-key')).toBe('missing-key');
  });

  it('should switch languages and replace previous server overrides', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    I18nUtils.applyLanguage('zh_CN', { title: '控制面板', host: '主机' });
    expect(I18nUtils.t('title')).toBe('控制面板');
    expect(I18nUtils.t('host')).toBe('主机');

    I18nUtils.applyLanguage('ru_RU', { title: 'Панель управления' });

    expect(I18nUtils.getLanguage()).toBe('ru_RU');
    expect(I18nUtils.t('title')).toBe('Панель управления');
    expect(I18nUtils.t('host')).toBe('Host');
  });

  it('should ignore non-string values from server locale data', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;
    const messages: Record<string, string> = {
      title: 123 as unknown as string,
      host: 'Hôte'
    };

    I18nUtils.applyLanguage('fr_FR', messages);

    expect(I18nUtils.t('title')).toBe('Control Panel');
    expect(I18nUtils.t('host')).toBe('Hôte');
  });

  it('should fall back to en_US defaults when the server echoes raw keys', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;
    const messages: Record<string, string> = {
      '#102': '#102',
      '#106': '#106',
      title: 'Titre'
    };

    I18nUtils.applyLanguage('fr_FR', messages);

    expect(I18nUtils.t('#102')).toBe('Error loading config');
    expect(I18nUtils.t('#106')).toBe('Error saving configuration');
    expect(I18nUtils.t('title')).toBe('Titre');
  });
});
