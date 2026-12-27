import { beforeEach, describe, expect, it, vi } from 'vitest';

import ProfileUtils, {
  CreateProfileUnit,
  ProfileManager
} from '../src/utils/profile';
import { EMenu } from '../src/enums/EMenu';
import { ESelectProfileMenu } from '../src/enums/ESelectProfileMenu';
import { ELanguage } from '../src/enums/ELanguage';
import type { IProfile } from '../src/interfaces/IProfile';

const mocks = vi.hoisted(
  (): {
    input: ReturnType<typeof vi.fn>;
    select: ReturnType<typeof vi.fn>;
    separator: ReturnType<typeof vi.fn>;
    configReload: ReturnType<typeof vi.fn>;
    loggerInfo: ReturnType<typeof vi.fn>;
    saveFile: ReturnType<typeof vi.fn>;
    formatConfigurationTemplate: ReturnType<typeof vi.fn>;
    exitWithMessage: ReturnType<typeof vi.fn>;
    app: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    createManager: ReturnType<typeof vi.fn>;
  } => ({
    input: vi.fn(),
    select: vi.fn(),
    separator: vi.fn(),
    configReload: vi.fn(),
    loggerInfo: vi.fn(),
    saveFile: vi.fn(),
    formatConfigurationTemplate: vi.fn(
      (config: unknown): string => `formatted:${JSON.stringify(config)}`
    ),
    exitWithMessage: vi.fn(),
    app: vi.fn(),
    options: vi.fn(),
    createManager: vi.fn()
  })
);

vi.mock('@inquirer/prompts', () => ({
  input: mocks.input,
  select: mocks.select,
  Separator: class MockSeparator {
    public readonly separator: string;

    public constructor(separator: string) {
      this.separator = separator;
      mocks.separator(separator);
    }
  }
}));

vi.mock('../src/config', () => ({
  default: {
    MESSAGE: {
      FORCE_EXIT: 'force-exit',
      AUTO_EXIT: 'auto-exit'
    },
    LANGUAGE: {
      translate: (key: string): string =>
        key === '164'
          ? '✅ Configuration completed. Please restart the project to take effect.'
          : key
    },
    reload: mocks.configReload
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    info: mocks.loggerInfo,
    warn: vi.fn(),
    error: vi.fn()
  }
}));

vi.mock('../src/utils/base', () => ({
  default: {
    createLogSeparator: vi.fn((): ReturnType<typeof vi.fn> => vi.fn()),
    saveFile: mocks.saveFile,
    formatConfigurationTemplate: mocks.formatConfigurationTemplate,
    exitWithMessage: mocks.exitWithMessage
  }
}));

vi.mock('../src/app', () => ({
  default: mocks.app
}));

vi.mock('../src/utils/options', () => ({
  default: mocks.options
}));

vi.mock('../src/utils/profileManager', () => ({
  default: {
    create: mocks.createManager
  }
}));

interface FakeProfileManager {
  getLastUsed: string;
  getProfiles: Array<IProfile>;
  getFilePathById: ReturnType<typeof vi.fn>;
  getNameById: ReturnType<typeof vi.fn>;
  buildProfilePath: ReturnType<typeof vi.fn>;
  setProfile: ReturnType<typeof vi.fn>;
}

function setupManager(
  profiles: Array<IProfile> = [{ name: 'Profile A', uuid: 'last-uuid' }]
): FakeProfileManager {
  const manager: FakeProfileManager = {
    getLastUsed: 'last-uuid',
    getProfiles: profiles,
    getFilePathById: vi.fn((uuid: string): string => `/profiles/${uuid}.toml`),
    getNameById: vi.fn((uuid: string): string => {
      return (
        profiles.find((profile: IProfile): boolean => profile.uuid === uuid)
          ?.name ?? 'null'
      );
    }),
    buildProfilePath: vi.fn(
      (name: string): string => `/profiles/new-${name}.toml`
    ),
    setProfile: vi.fn()
  };
  mocks.createManager.mockReturnValue(manager);
  return manager;
}

async function flushMicrotasks(times: number = 6): Promise<void> {
  for (let i: number = 0; i < times; i += 1) {
    await Promise.resolve();
  }
}

describe('ProfileUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    for (const mock of [
      mocks.input,
      mocks.select,
      mocks.separator,
      mocks.configReload,
      mocks.loggerInfo,
      mocks.saveFile,
      mocks.exitWithMessage,
      mocks.app,
      mocks.options,
      mocks.createManager
    ]) {
      mock.mockReset();
    }
    mocks.formatConfigurationTemplate.mockImplementation(
      (config: unknown): string => `formatted:${JSON.stringify(config)}`
    );
    setupManager();
  });

  it('continues to the app for the last used profile from the main menu', async (): Promise<void> => {
    mocks.select.mockResolvedValueOnce(EMenu.CONTINUE);

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.app).toHaveBeenCalledWith('last-uuid');
    });
    expect(mocks.select).toHaveBeenCalledTimes(1);
    const options: {
      message: string;
      choices: Array<{ name: string; value: EMenu }>;
    } = mocks.select.mock.calls[0][0];
    expect(options.message).toBe('Menu: ');
    expect(options.choices).toEqual([
      {
        name: 'Continue? (Profile A)',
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
    ]);
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('resolves true after continuing and false after exiting', async (): Promise<void> => {
    mocks.select.mockResolvedValueOnce(EMenu.CONTINUE);
    await expect(ProfileUtils()).resolves.toBe(true);

    mocks.select.mockResolvedValueOnce(EMenu.EXIT);
    await expect(ProfileUtils()).resolves.toBe(false);
  });

  it('exits from the main menu', async (): Promise<void> => {
    mocks.select.mockResolvedValueOnce(EMenu.EXIT);

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.exitWithMessage).toHaveBeenCalledWith();
    });
    expect(mocks.app).not.toHaveBeenCalled();
  });

  it('lists profiles, selects one and reloads config before reopening the menu', async (): Promise<void> => {
    const manager: FakeProfileManager = setupManager([
      { name: 'Profile A', uuid: 'a' },
      { name: 'Profile B', uuid: 'b' }
    ]);
    mocks.select
      .mockResolvedValueOnce(EMenu.PROFILE)
      .mockResolvedValueOnce('a')
      .mockResolvedValueOnce(EMenu.EXIT);

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.exitWithMessage).toHaveBeenCalledWith();
    });
    expect(mocks.select).toHaveBeenCalledTimes(3);
    const profileMenu: {
      message: string;
      choices: Array<{
        name?: string;
        value?: string;
      }>;
    } = mocks.select.mock.calls[1][0];
    expect(profileMenu.message).toBe('Profile Menu: ');
    expect(profileMenu.choices).toHaveLength(5);
    expect(profileMenu.choices[0]).toEqual({
      name: 'Create an Profile',
      value: ESelectProfileMenu.CREATE
    });
    expect(profileMenu.choices[1]).toEqual({
      name: 'Back',
      value: ESelectProfileMenu.BACK
    });
    expect(mocks.separator).toHaveBeenCalledWith('---------------------');
    expect(profileMenu.choices[3]).toEqual({
      value: 'a',
      name: 'Profile A'
    });
    expect(profileMenu.choices[4]).toEqual({
      value: 'b',
      name: 'Profile B'
    });
    expect(manager.getNameById).toHaveBeenCalledWith('a');
    expect(manager.getNameById).toHaveBeenCalledWith('b');
    expect(manager.setProfile).toHaveBeenCalledWith('a');
    expect(mocks.configReload).toHaveBeenCalledTimes(1);
    expect(manager.setProfile.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.configReload.mock.invocationCallOrder[0]
    );
    expect(mocks.app).not.toHaveBeenCalled();
  });

  it('returns to the main menu when Back is selected in the profile menu', async (): Promise<void> => {
    const manager: FakeProfileManager = setupManager();
    mocks.select
      .mockResolvedValueOnce(EMenu.PROFILE)
      .mockResolvedValueOnce(ESelectProfileMenu.BACK)
      .mockResolvedValueOnce(EMenu.EXIT);

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.exitWithMessage).toHaveBeenCalledWith();
    });
    expect(mocks.select).toHaveBeenCalledTimes(3);
    expect(manager.setProfile).not.toHaveBeenCalled();
    expect(mocks.configReload).not.toHaveBeenCalled();
  });

  it('creates a profile from the profile menu', async (): Promise<void> => {
    mocks.select
      .mockResolvedValueOnce(EMenu.PROFILE)
      .mockResolvedValueOnce(ESelectProfileMenu.CREATE);
    mocks.input.mockResolvedValueOnce('New Profile');
    mocks.options.mockResolvedValueOnce(void 0);

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.options).toHaveBeenCalledTimes(1);
    });
    const inputOptions: {
      message: string;
      default: string;
      required: boolean;
    } = mocks.input.mock.calls[0][0];
    expect(inputOptions.message).toBe('Create an Profile: ');
    expect(inputOptions.default).toBe('Default');
    expect(inputOptions.required).toBe(true);
    await flushMicrotasks();
    expect(mocks.saveFile).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('force exits when the main menu prompt throws synchronously', (): void => {
    mocks.select.mockImplementationOnce((): never => {
      throw new Error('closed');
    });

    ProfileUtils();

    expect(mocks.exitWithMessage).toHaveBeenCalledWith('force-exit');
    expect(mocks.app).not.toHaveBeenCalled();
  });

  it('force exits when the profile menu prompt rejects', async (): Promise<void> => {
    mocks.select
      .mockResolvedValueOnce(EMenu.PROFILE)
      .mockRejectedValueOnce(new Error('closed'));

    ProfileUtils();

    await vi.waitFor((): void => {
      expect(mocks.exitWithMessage).toHaveBeenCalledWith('force-exit');
    });
    expect(mocks.app).not.toHaveBeenCalled();
  });

  describe('CreateProfileUnit', (): void => {
    it('validates uniqueness, saves the formatted configuration and exits automatically', async (): Promise<void> => {
      const manager: FakeProfileManager = setupManager([
        { name: 'Profile A', uuid: 'a' }
      ]);
      const generatedConfig = {
        host: '0.0.0.0',
        port: 5700,
        language: ELanguage.EN_US,
        identifier: '$',
        roomid: 9329583,
        userid: 0,
        username_bili: 'lZiMUl',
        username_xbox: 'lZiMUl',
        resourcePack: false,
        join: false,
        follow: false,
        share: false,
        view: false,
        online: false,
        like: true,
        danmaku: true,
        gift: true,
        geyser: false,
        floodgate: false
      };
      mocks.input.mockResolvedValueOnce('NewProfile');
      mocks.options.mockResolvedValueOnce(generatedConfig);

      await CreateProfileUnit();

      await vi.waitFor((): void => {
        expect(mocks.saveFile).toHaveBeenCalled();
      });
      const inputOptions: {
        validate: (value: string) => string | boolean;
      } = mocks.input.mock.calls[0][0];
      expect(inputOptions.validate('Profile A')).toBe(
        '⚠ The name already exists. Please use a different name.'
      );
      expect(inputOptions.validate('NewProfile')).toBe(true);
      expect(manager.buildProfilePath).toHaveBeenCalledWith('NewProfile');
      expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith(
        generatedConfig
      );
      expect(mocks.saveFile).toHaveBeenCalledWith(
        '/profiles/new-NewProfile.toml',
        `formatted:${JSON.stringify(generatedConfig)}`
      );
      expect(mocks.loggerInfo).toHaveBeenCalledWith(
        '✅ Configuration completed. Please restart the project to take effect.'
      );
      expect(mocks.exitWithMessage).toHaveBeenCalledWith('auto-exit', 2);
      expect(
        mocks.formatConfigurationTemplate.mock.invocationCallOrder[0]
      ).toBeLessThan(mocks.saveFile.mock.invocationCallOrder[0]);
    });

    it('does not save when options generation returns nothing', async (): Promise<void> => {
      mocks.input.mockResolvedValueOnce('CancelledProfile');
      mocks.options.mockResolvedValueOnce(void 0);

      await CreateProfileUnit();
      await flushMicrotasks();

      expect(mocks.options).toHaveBeenCalledTimes(1);
      expect(mocks.saveFile).not.toHaveBeenCalled();
      expect(mocks.loggerInfo).not.toHaveBeenCalled();
      expect(mocks.exitWithMessage).not.toHaveBeenCalled();
    });

    it('force exits when the profile name prompt rejects', async (): Promise<void> => {
      mocks.input.mockRejectedValueOnce(new Error('cancelled'));

      await CreateProfileUnit();

      expect(mocks.exitWithMessage).toHaveBeenCalledWith('force-exit');
      expect(mocks.saveFile).not.toHaveBeenCalled();
    });
  });

  it('exports the ProfileManager from the profile manager module', (): void => {
    expect(ProfileManager.create).toBe(mocks.createManager);
  });
});
