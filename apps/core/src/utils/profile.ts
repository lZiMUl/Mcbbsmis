import { input, select, Separator } from '@inquirer/prompts';
import Config from '../config';
import { LOGGER } from './logger';
import { EMenu } from '../enums/EMenu';
import { ESelectProfileMenu } from '../enums/ESelectProfileMenu';
import BaseUtils from './base';
import type { IOptionsGenerator } from '../interfaces/IOptionsGenerator';
import type { IProfile } from '../interfaces/IProfile';
import type { TChoice } from '../types/TChoice';
import type { TLogSeparator } from '../types/TLogSeparator';
import App from '../app';
import optionsUtils from './options';
import ProfileManager from './profileManager';

const stepBar: TLogSeparator = BaseUtils.createLogSeparator(0);

async function createProfileUnit(): Promise<void> {
  try {
    const profileManager: ProfileManager = ProfileManager.create();
    const profileName: string = await input({
      message: 'Create an Profile: ',
      default: 'Default',
      required: true,
      validate: (value: string): string | boolean => {
        const exists: boolean = profileManager.getProfiles.some(
          ({ name }: IProfile) => name === value
        );

        return exists
          ? '⚠ The name already exists. Please use a different name.'
          : true;
      }
    });

    const result: IOptionsGenerator | void = await optionsUtils();
    if (result) {
      BaseUtils.saveFile(
        profileManager.buildProfilePath(profileName),
        BaseUtils.formatConfigurationTemplate(result)
      );
      LOGGER.info(Config.LANGUAGE.translate('164'));
      BaseUtils.exitWithMessage(Config.MESSAGE.AUTO_EXIT, 2);
    }
  } catch {
    BaseUtils.exitWithMessage(Config.MESSAGE.FORCE_EXIT);
  }
}

async function selectProfile(
  profileManager: ProfileManager,
  onBack: () => Promise<boolean>
): Promise<boolean> {
  try {
    stepBar('Mcbbsmis Profile Menu');
    const selectProfileMenu: ESelectProfileMenu | string = await select({
      message: 'Profile Menu: ',
      choices: [
        {
          name: `Create an Profile`,
          value: ESelectProfileMenu.CREATE
        },
        {
          name: 'Back',
          value: ESelectProfileMenu.BACK
        },
        new Separator('---------------------'),
        ...profileManager.getProfiles.map(({ uuid }: IProfile): TChoice => {
          return {
            value: uuid,
            name: profileManager.getNameById(uuid)
          };
        })
      ]
    });

    switch (selectProfileMenu) {
      case ESelectProfileMenu.CREATE:
        await createProfileUnit();
        return false;
      case ESelectProfileMenu.BACK:
        return await onBack();

      default:
        profileManager.setProfile(selectProfileMenu);
        Config.reload();
        return await onBack();
    }
  } catch {
    BaseUtils.exitWithMessage(Config.MESSAGE.FORCE_EXIT);
    return false;
  }
}

async function profileUtils(): Promise<boolean> {
  const profileManager: ProfileManager = ProfileManager.create();

  try {
    // Menu
    stepBar('Mcbbsmis Main Menu');
    const menu: EMenu = await select({
      message: 'Menu: ',
      choices: [
        {
          name: `Continue? (${profileManager.getNameById(profileManager.getLastUsed)})`,
          value: EMenu.CONTINUE
        },
        {
          name: 'Select an profile',
          value: EMenu.PROFILE
        },
        {
          name: 'Exit',
          value: EMenu.EXIT
        }
      ]
    });
    switch (menu) {
      case EMenu.CONTINUE:
        App(profileManager.getLastUsed);
        return true;
      case EMenu.PROFILE:
        return await selectProfile(profileManager, profileUtils);
      case EMenu.EXIT:
        BaseUtils.exitWithMessage();
        return false;
    }
  } catch {
    BaseUtils.exitWithMessage(Config.MESSAGE.FORCE_EXIT);
  }
  return false;
}

export default profileUtils;
export { ProfileManager, createProfileUnit };
