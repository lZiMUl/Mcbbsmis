import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';

import i18next from 'i18next';
import type { i18n, Resource } from 'i18next';
import { parse } from 'toml';

import { ELanguage } from '../enums/ELanguage';
import type { IGlobalConfig } from '../interfaces/IGlobalConfig';
import { formatMessage } from './formatMessage';
import InitUtils from './init';
import ProfileManager from './profileManager';
import {
  CONFIG_ROOT_PATH as SHARED_CONFIG_ROOT_PATH,
  PROFILES_DIR_PATH as SHARED_PROFILES_DIR_PATH
} from './paths';
import { LOGGER } from './logger';

function resolveLookupKey(key: string): string {
  return key.startsWith('#') ? key : `#${key}`;
}

class LanguageConfig {
  public static readonly CONFIG_ROOT_PATH: string = SHARED_CONFIG_ROOT_PATH;
  public static readonly PROFILES_DIR_PATH: string = SHARED_PROFILES_DIR_PATH;
  public static readonly ProfileManager: ProfileManager = ProfileManager.create(
    LanguageConfig.PROFILES_DIR_PATH
  );
  static CONFIG_FILE_PATH: string = LanguageConfig.resolveProfilePath();

  private static resolveProfilePath(): string {
    return LanguageConfig.ProfileManager.getFilePathById(
      LanguageConfig.ProfileManager.getLastUsed
    );
  }

  public static refreshProfilePath(): void {
    LanguageConfig.CONFIG_FILE_PATH = LanguageConfig.resolveProfilePath();
  }

  public static get<
    T extends keyof IGlobalConfig,
    V extends keyof IGlobalConfig[T]
  >(root: T, key: V): IGlobalConfig[T][V] {
    if (!existsSync(LanguageConfig.CONFIG_FILE_PATH)) {
      void InitUtils();
    }

    const CONFIG_CONTENT: IGlobalConfig = parse(
      readFileSync(LanguageConfig.CONFIG_FILE_PATH, {
        encoding: 'utf-8',
        flag: 'r'
      })
    );
    return CONFIG_CONTENT[root][key];
  }
}

class LanguageUtils {
  private static readonly DEFAULT_LANGUAGE: ELanguage = ELanguage.EN_US;
  private readonly rootPath: string;
  private readonly i18n: i18n;
  private readonly loadFailures: Map<ELanguage, string> = new Map();

  public constructor(rootPath: string) {
    this.rootPath = rootPath;
    const resources: Resource = this.loadResources();
    const language: ELanguage = this.resolveLanguage(resources);
    this.i18n = i18next.createInstance();
    this.i18n.init({
      lng: language,
      fallbackLng: LanguageUtils.DEFAULT_LANGUAGE,
      resources,
      keySeparator: false,
      nsSeparator: false,
      interpolation: { escapeValue: false },
      initAsync: false,
      load: 'currentOnly'
    });
    this.logLoadFailures(language);
  }

  public reload(): void {
    LanguageConfig.refreshProfilePath();
    const resources: Resource = this.loadResources();
    for (const language of Object.values(ELanguage)) {
      this.i18n.removeResourceBundle(language, 'translation');
    }
    for (const language of Object.keys(resources)) {
      this.i18n.addResourceBundle(
        language,
        'translation',
        resources[language].translation,
        true,
        true
      );
    }
    const language: ELanguage = this.resolveLanguage(resources);
    void this.i18n.changeLanguage(language);
    this.logLoadFailures(language);
  }

  public translate(key: string): string {
    return this.i18n.t(resolveLookupKey(key));
  }

  public translateIn(language: ELanguage, key: string): string {
    return this.i18n.getFixedT(language, 'translation')(resolveLookupKey(key));
  }

  private resolveLanguage(resources: Resource): ELanguage {
    try {
      const configured: ELanguage = LanguageConfig.get('global', 'language');
      if (resources[configured] !== void 0) {
        return configured;
      }
    } catch {
      return LanguageUtils.DEFAULT_LANGUAGE;
    }
    return LanguageUtils.DEFAULT_LANGUAGE;
  }

  private loadResources(): Resource {
    this.loadFailures.clear();
    const resources: Resource = {};
    for (const language of Object.values(ELanguage)) {
      try {
        resources[language] = {
          translation: this.parseLanguageFile(language)
        };
      } catch (error: unknown) {
        if (language === LanguageUtils.DEFAULT_LANGUAGE) {
          throw error;
        }
        this.loadFailures.set(
          language,
          error instanceof Error ? error.message : String(error)
        );
      }
    }
    return resources;
  }

  private logLoadFailures(language: ELanguage): void {
    for (const [failedLanguage, message] of this.loadFailures) {
      LOGGER.warn(
        formatMessage(this.translateIn(language, '126'), [
          failedLanguage,
          message
        ])
      );
    }
    this.loadFailures.clear();
  }

  private parseLanguageFile(language: ELanguage): Record<string, string> {
    const content: string = this.readLanguageFile(language);
    try {
      const parsed: unknown = JSON.parse(content);
      if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        throw new Error(`Language file for ${language} must be a JSON object.`);
      }
      const translations: Record<string, string> = {};
      for (const [key, value] of Object.entries(
        parsed as Record<string, unknown>
      )) {
        if (typeof value !== 'string') {
          throw new Error(
            `Translation value for ${language} must be a string: ${key}`
          );
        }
        translations[key] = value;
      }
      return translations;
    } catch (err: unknown) {
      if (err instanceof Error) {
        throw new Error(
          `Failed to parse language file for ${language}: ${err.message}`,
          { cause: err }
        );
      } else {
        throw new Error(
          'Unknown error occurred while parsing the language file.',
          { cause: err }
        );
      }
    }
  }

  private readLanguageFile(language: ELanguage): string {
    try {
      return readFileSync(join(this.rootPath, 'lang', `${language}.json`), {
        encoding: 'utf-8',
        flag: 'r'
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        throw new Error(
          `Failed to read language file for ${language}: ${err.message}`,
          { cause: err }
        );
      } else {
        throw new Error(
          'Unknown error occurred while reading the language file.',
          { cause: err }
        );
      }
    }
  }
}

export default LanguageUtils;
