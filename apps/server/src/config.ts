import { name, version } from '../../../package.json';
import { join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';

import { parse } from 'toml';

import type { IGlobalConfig } from './interfaces/IGlobalConfig';
import type { INetworkUrl } from './interfaces/INetworkUrl';

import BaseUtils from './utils/base';
import InitUtils from './utils/init';
import LanguageUtils from './utils/language';
import {
  CONFIG_ROOT_PATH as SHARED_CONFIG_ROOT_PATH,
  PROFILES_DIR_PATH as SHARED_PROFILES_DIR_PATH,
  USER_HOME_PATH as SHARED_USER_HOME_PATH
} from './utils/paths';
import ProfileManagerUtils from './utils/profileManager';
import EmojiUtils from './utils/emoji';
import { LOGGER } from './utils/logger';

class Config {
  // App Config
  public static readonly APP_NAME: string = name
    .split('')
    .map((item: string, index: number): string =>
      !index ? item.toUpperCase() : item.toLowerCase()
    )
    .join('');
  public static readonly APP_VERSION: string = version;
  public static readonly APP_UUID: string =
    '9f7eb9ce-6a2a-4267-8923-494fd42ded83';
  public static readonly STARTUP_TIMESTAMP: string =
    BaseUtils.getCurrentTimestamp();

  // Path Config
  public static readonly ROOT_PATH: string = resolve('.');
  public static readonly PROJECT_ROOT_PATH: string = resolve(
    __dirname,
    '../../..'
  );
  public static readonly USER_HOME_PATH: string = SHARED_USER_HOME_PATH;
  public static readonly CONFIG_ROOT_PATH: string = SHARED_CONFIG_ROOT_PATH;
  public static readonly PROFILES_FILE_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'profiles.json'
  );
  public static readonly PROFILES_DIR_PATH: string = SHARED_PROFILES_DIR_PATH;
  public static readonly COOKIES_DIR_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'cookies'
  );
  public static readonly PLUGINS_DIR_PATH: string = join(
    Config.USER_HOME_PATH,
    '.local',
    'share',
    'mcbbsmis',
    'plugins'
  );
  public static readonly PLUGINS_STATE_FILE_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'plugins.json'
  );
  public static readonly BLACKLIST_FILE_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'blacklist.json'
  );
  public static readonly KEYWORDS_FILE_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'keywords.json'
  );
  public static readonly ALIASES_FILE_PATH: string = join(
    Config.CONFIG_ROOT_PATH,
    'aliases.json'
  );
  public static readonly DATA_DIR_PATH: string = join(Config.ROOT_PATH, 'data');
  public static readonly EMOJIS_FILE_PATH: string = join(
    Config.DATA_DIR_PATH,
    'emojis.json'
  );
  public static readonly EMOJIS: EmojiUtils = EmojiUtils.create(
    Config.EMOJIS_FILE_PATH
  );

  public static readonly PROTO_PATH: string = join(Config.ROOT_PATH, 'proto');
  public static readonly PROTO_FILE_PATH: string = join(
    Config.PROTO_PATH,
    'InteractWordV2.proto'
  );

  static readonly ProfileManager: ProfileManagerUtils =
    ProfileManagerUtils.create(Config.PROFILES_FILE_PATH);

  public static readonly NETWORK_URL: INetworkUrl = {
    BaseUrl: 'https://projects.lzimul.com',
    UpdatePath: '/mcbbsmis/api/update_info',
    NotificationsPath: '/services/mcbbsmis/api/notifications'
  };

  // i18n Config
  public static readonly LANGUAGE: LanguageUtils = new LanguageUtils(
    Config.ROOT_PATH
  );

  public static CONFIG_CONTENT: IGlobalConfig;
  private static readonly EXIT_MESSAGE: Readonly<{
    AUTO_EXIT: string;
    FORCE_EXIT: string;
  }> = {
    AUTO_EXIT: 'The program will exit automatically in 2 seconds...\n',
    FORCE_EXIT: 'Project was forcibly stopped by the user.'
  } as const;
  public static readonly MESSAGE: typeof Config.EXIT_MESSAGE =
    Config.EXIT_MESSAGE;

  public static get getProfilePath(): string {
    return Config.ProfileManager.getFilePathById(
      Config.ProfileManager.getLastUsed
    );
  }

  private static parseConfigContent(): IGlobalConfig {
    const content: Partial<IGlobalConfig> = parse(
      readFileSync(Config.getProfilePath, {
        encoding: 'utf-8',
        flag: 'r'
      })
    ) as Partial<IGlobalConfig>;
    if (content.bilibili && content.bilibili.userid === void 0) {
      content.bilibili.userid = 0;
    }
    return content as IGlobalConfig;
  }

  public static reload(): void {
    try {
      Config.CONFIG_CONTENT = Config.parseConfigContent();
    } catch {
      LOGGER.error(Config.LANGUAGE.translate('#7'));
      if (!Config.CONFIG_CONTENT) {
        InitUtils(true);
        try {
          Config.CONFIG_CONTENT = Config.parseConfigContent();
        } catch {
          LOGGER.error(Config.LANGUAGE.translate('#7'));
        }
      }
      return;
    }

    try {
      Config.LANGUAGE.reload();
    } catch {
      LOGGER.error(Config.LANGUAGE.translate('#7'));
    }
  }

  public static get<
    T extends keyof IGlobalConfig,
    V extends keyof IGlobalConfig[T]
  >(root: T, key: V): IGlobalConfig[T][V] {
    try {
      if (!Config.CONFIG_CONTENT) {
        Config.reload();
      }
      const data: IGlobalConfig[T][V] = Config.CONFIG_CONTENT[root][key];
      if (data === void 0) {
        throw new Error(
          `Missing configuration entry: ${root as string}.${key as string}`
        );
      }
      LOGGER.debug(
        `${Config.LANGUAGE.translate('#6')}: [${root} -> ${key as string}] => ${data}`
      );
      return data;
    } catch (error: unknown) {
      LOGGER.error(Config.LANGUAGE.translate('#7'));
      throw error;
    }
  }
}

export default Config;
