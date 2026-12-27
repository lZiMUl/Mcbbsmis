import { beforeEach, describe, expect, it, vi } from 'vitest';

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

  it('should return the key itself before any server locale is applied', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    expect(I18nUtils.getLanguage()).toBe('en_US');
    expect(I18nUtils.t('title')).toBe('title');
    expect(I18nUtils.t('save-configuration')).toBe('save-configuration');
    expect(I18nUtils.t('#100')).toBe('#100');
    expect(I18nUtils.t('unknown-key')).toBe('unknown-key');
  });

  it('should apply server locale data and translate known keys', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;
    const messages: Record<string, string> = {
      title: '控制面板',
      'save-configuration': '保存配置',
      '#100': '启动中...'
    };

    I18nUtils.applyLanguage('zh_CN', messages);

    expect(I18nUtils.getLanguage()).toBe('zh_CN');
    expect(I18nUtils.t('title')).toBe('控制面板');
    expect(I18nUtils.t('save-configuration')).toBe('保存配置');
    expect(I18nUtils.t('#100')).toBe('启动中...');
  });

  it('should return the key itself when no server translation exists', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    I18nUtils.applyLanguage('zh_CN', { title: '控制面板' });

    expect(I18nUtils.t('host')).toBe('host');
    expect(I18nUtils.t('#106')).toBe('#106');
    expect(I18nUtils.t('missing-key')).toBe('missing-key');
  });

  it('should switch languages and replace previous server messages', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;

    I18nUtils.applyLanguage('zh_CN', { title: '控制面板', host: '主机' });
    expect(I18nUtils.t('title')).toBe('控制面板');
    expect(I18nUtils.t('host')).toBe('主机');

    I18nUtils.applyLanguage('ru_RU', { title: 'Панель управления' });

    expect(I18nUtils.getLanguage()).toBe('ru_RU');
    expect(I18nUtils.t('title')).toBe('Панель управления');
    expect(I18nUtils.t('host')).toBe('host');
  });

  it('should ignore raw key echoes returned by the server', async (): Promise<void> => {
    const i18nModule: typeof import('../src/utils/i18nUtils') =
      await loadI18nUtils();
    const I18nUtils: typeof i18nModule.default = i18nModule.default;
    const messages: Record<string, string> = {
      '#102': '#102',
      '#106': '#106',
      title: 'Titre'
    };

    I18nUtils.applyLanguage('fr_FR', messages);

    expect(I18nUtils.t('#102')).toBe('#102');
    expect(I18nUtils.t('#106')).toBe('#106');
    expect(I18nUtils.t('title')).toBe('Titre');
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

    expect(I18nUtils.t('title')).toBe('title');
    expect(I18nUtils.t('host')).toBe('Hôte');
  });
});
