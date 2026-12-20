import { existsSync, mkdirSync } from 'node:fs';
import Config from '../config';
import { LOGGER } from './loggerUtils';
import BaseUtils from './baseUtils';
import { ELanguage } from '../enums/ELanguage';
import ProfileUtils, { CreateProfileUnit } from './profileUtils';
import ProfileManager from './profileManagerUtils';
import App from '../index';
import { canPromptUser } from './terminalUtils';

function abortWithoutPrompt(): void {
  LOGGER.error(Config.LANGUAGE.translate('#33'));
  LOGGER.error(Config.LANGUAGE.translate('#34'));
  BaseUtils.exitWithMessage(void 0, 1, 1);
}

function InitUtils(force: boolean = false): void {
  if (!existsSync(Config.CONFIG_ROOT_PATH)) {
    mkdirSync(Config.CONFIG_ROOT_PATH, { recursive: true });
  }
  if (!existsSync(Config.PROFILES_DIR_PATH)) {
    mkdirSync(Config.PROFILES_DIR_PATH, { recursive: true });
  }
  if (!existsSync(Config.COOKIES_DIR_PATH)) {
    mkdirSync(Config.COOKIES_DIR_PATH, { recursive: true });
  }

  if (force) {
    LOGGER.info(Config.LANGUAGE.translate('#2'));
    BaseUtils.saveFile(
      Config.getProfilePath,
      BaseUtils.formatConfigurationTemplate({
        host: '0.0.0.0',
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
        username_bili: 'lZiMUl',
        username_xbox: 'lZiMUl',
        resourcePack: false,
        geyser: false,
        floodgate: false
      })
    );
    return;
  }

  const interactive: boolean = canPromptUser();
  const configurePanel: boolean =
    process.argv.includes('-c') || process.argv.includes('--configure-panel');
  const profilesExists: boolean = existsSync(Config.PROFILES_FILE_PATH);

  if (!interactive && configurePanel) {
    abortWithoutPrompt();
    return;
  }

  if (!profilesExists) {
    if (!interactive) {
      abortWithoutPrompt();
      return;
    }
    void CreateProfileUnit();
    return;
  }

  const profileManager: ProfileManager = ProfileManager.create();

  const profileExists: boolean = existsSync(
    profileManager.getFilePathById(profileManager.getLastUsed)
  );

  if (!profileExists) {
    LOGGER.warn(Config.LANGUAGE.translate('#1'));
    LOGGER.info(Config.LANGUAGE.translate('#2'));
    if (!interactive) {
      abortWithoutPrompt();
      return;
    }
    profileManager.delete();
    void CreateProfileUnit();
    return;
  }

  if (!interactive) {
    LOGGER.warn(Config.LANGUAGE.translate('#32'));
    App(profileManager.getLastUsed);
    return;
  }

  ProfileUtils();
}

export default InitUtils;
