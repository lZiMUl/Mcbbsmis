import { existsSync, mkdirSync } from 'node:fs';
import Config from '../config';
import { LOGGER } from './logger';
import BaseUtils from './base';
import { ELanguage } from '../enums/ELanguage';
import profileUtils, { createProfileUnit } from './profile';
import ProfileManager from './profileManager';

async function initUtils(force: boolean = false): Promise<boolean> {
  if (!existsSync(Config.CONFIG_ROOT_PATH)) {
    mkdirSync(Config.CONFIG_ROOT_PATH, { recursive: true });
  }
  if (!existsSync(Config.PROFILES_DIR_PATH)) {
    mkdirSync(Config.PROFILES_DIR_PATH, { recursive: true });
  }
  if (!existsSync(Config.COOKIES_DIR_PATH)) {
    mkdirSync(Config.COOKIES_DIR_PATH, { recursive: true });
  }
  if (!existsSync(Config.PLUGINS_DIR_PATH)) {
    mkdirSync(Config.PLUGINS_DIR_PATH, { recursive: true });
  }

  if (force) {
    LOGGER.info(Config.LANGUAGE.translate('2'));
    BaseUtils.saveFile(
      Config.getProfilePath,
      BaseUtils.formatConfigurationTemplate({
        host: '127.0.0.1',
        port: 5700,
        language: ELanguage.EN_US,
        identifier: '$',
        join: false,
        follow: false,
        share: false,
        view: false,
        online: false,
        like: true,
        danmaku: true,
        gift: true,
        roomid: 9329583,
        userid: 0,
        username_bili: 'lZiMUl',
        username_xbox: 'lZiMUl',
        resourcePack: false,
        geyser: false,
        floodgate: false
      })
    );
    return false;
  }

  const profilesExists: boolean = existsSync(Config.PROFILES_FILE_PATH);

  if (!profilesExists) {
    await createProfileUnit();
    return false;
  }

  const profileManager: ProfileManager = ProfileManager.create();

  const profileExists: boolean = existsSync(
    profileManager.getFilePathById(profileManager.getLastUsed)
  );

  if (!profileExists) {
    LOGGER.warn(Config.LANGUAGE.translate('1'));
    LOGGER.info(Config.LANGUAGE.translate('2'));
    profileManager.delete();
    await createProfileUnit();
    return false;
  }

  return await profileUtils();
}

export default initUtils;
