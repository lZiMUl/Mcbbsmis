import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { ELanguage } from '../src/enums/ELanguage';

const mocks = vi.hoisted(
  (): { configFilePath: string; init: ReturnType<typeof vi.fn> } => ({
    configFilePath: '',
    init: vi.fn()
  })
);

vi.mock('../src/config', () => ({
  default: {
    get getProfilePath(): string {
      return mocks.configFilePath;
    }
  }
}));

vi.mock('../src/utils/init', () => ({
  default: mocks.init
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

type LanguageUtilsConstructor = typeof import('../src/utils/language').default;

let LanguageUtils: LanguageUtilsConstructor;
let tempRoot: string = '';
let langDir: string = '';

function writeLangFile(
  language: string,
  entries: Record<string, string>
): void {
  writeFileSync(
    join(langDir, `${language}.json`),
    JSON.stringify(entries, null, 2),
    'utf-8'
  );
}

function writeConfig(language: string): void {
  writeFileSync(
    mocks.configFilePath,
    `[global]\nlanguage = "${language}"\n`,
    'utf-8'
  );
}

function writeDefaultLanguages(): void {
  writeLangFile('en_US', {
    '#-1': 'English under development',
    '#1': 'English one',
    '#2': 'English fallback',
    '#27': 'Welcome %s'
  });
  writeLangFile('zh_CN', {
    '#-1': '中文开发中',
    '#1': '中文一',
    '#27': '欢迎 %s'
  });
}

describe('LanguageUtils', (): void => {
  beforeAll(async (): Promise<void> => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-language-'));
    langDir = join(tempRoot, 'lang');
    mkdirSync(langDir, { recursive: true });
    mocks.configFilePath = join(tempRoot, 'profile.toml');
    const module: typeof import('../src/utils/language') =
      await import('../src/utils/language');
    LanguageUtils = module.default;
  });

  afterAll((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  beforeEach((): void => {
    writeDefaultLanguages();
    writeConfig('en_US');
    mocks.init.mockClear();
  });

  it('loads numeric keys including negative keys and keeps %s placeholders', (): void => {
    writeConfig('zh_CN');

    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('-1')).toBe('中文开发中');
    expect(language.translate('1')).toBe('中文一');
    expect(language.translate('27')).toBe('欢迎 %s');
  });

  it('falls back to the default language for missing translations', (): void => {
    writeConfig('zh_CN');

    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('2')).toBe('English fallback');
  });

  it('falls back to en_US when the configured language file is missing', (): void => {
    writeConfig('ja_JP');

    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('1')).toBe('English one');
  });

  it('falls back to en_US without initializing config when the profile config is missing', async (): Promise<void> => {
    const rejections: Array<unknown> = [];
    function handleRejection(reason: unknown): void {
      rejections.push(reason);
    }
    mocks.init.mockRejectedValueOnce(
      new Error('InitUtils must not run during language initialization')
    );
    process.on('unhandledRejection', handleRejection);
    try {
      rmSync(mocks.configFilePath, { force: true });

      const language: InstanceType<LanguageUtilsConstructor> =
        new LanguageUtils(tempRoot);
      await new Promise<void>((resolve: () => void): void => {
        setImmediate(resolve);
      });

      expect(mocks.init).not.toHaveBeenCalled();
      expect(rejections).toEqual([]);
      expect(language.translate('1')).toBe('English one');
      expect(language.translateIn(ELanguage.ZH_CN, '1')).toBe('中文一');
    } finally {
      process.off('unhandledRejection', handleRejection);
    }
  });

  it('returns the key when a translation does not exist', (): void => {
    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('9999')).toBe('#9999');
  });

  it('translates in a requested language without changing the configured language', (): void => {
    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('1')).toBe('English one');
    expect(language.translateIn(ELanguage.ZH_CN, '1')).toBe('中文一');
    expect(language.translateIn(ELanguage.ZH_CN, '2')).toBe('English fallback');
    expect(language.translateIn(ELanguage.ZH_CN, '9999')).toBe('#9999');
    expect(language.translate('1')).toBe('English one');
  });

  it('reloads resources and switches language', (): void => {
    const language: InstanceType<LanguageUtilsConstructor> = new LanguageUtils(
      tempRoot
    );

    expect(language.translate('1')).toBe('English one');

    writeConfig('zh_CN');
    language.reload();
    expect(language.translate('1')).toBe('中文一');

    writeLangFile('en_US', {
      '#-1': 'Updated under development',
      '#1': 'Updated one',
      '#27': 'Updated %s'
    });
    writeConfig('en_US');
    language.reload();
    expect(language.translate('1')).toBe('Updated one');
  });

  it('throws when the default language file is missing', (): void => {
    rmSync(join(langDir, 'en_US.json'));

    expect((): void => {
      new LanguageUtils(tempRoot);
    }).toThrow('Failed to read language file for en_US');
  });
});
