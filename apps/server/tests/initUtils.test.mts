import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import InitUtils from '../src/utils/initUtils';
import { ELanguage } from '../src/enums/ELanguage';

const mocks = vi.hoisted(
  (): {
    configRoot: string;
    profilesDir: string;
    cookiesDir: string;
    profilesFile: string;
    profilePath: string;
    translate: ReturnType<typeof vi.fn>;
    logError: ReturnType<typeof vi.fn>;
    logWarn: ReturnType<typeof vi.fn>;
    logInfo: ReturnType<typeof vi.fn>;
    exitWithMessage: ReturnType<typeof vi.fn>;
    saveFile: ReturnType<typeof vi.fn>;
    formatConfigurationTemplate: ReturnType<typeof vi.fn>;
    profileUtils: ReturnType<typeof vi.fn>;
    createProfileUnit: ReturnType<typeof vi.fn>;
    createProfileManager: ReturnType<typeof vi.fn>;
    app: ReturnType<typeof vi.fn>;
    canPromptUser: ReturnType<typeof vi.fn>;
  } => ({
    configRoot: '',
    profilesDir: '',
    cookiesDir: '',
    profilesFile: '',
    profilePath: '',
    translate: vi.fn((key: string): string => `T(${key})`),
    logError: vi.fn(),
    logWarn: vi.fn(),
    logInfo: vi.fn(),
    exitWithMessage: vi.fn(),
    saveFile: vi.fn(),
    formatConfigurationTemplate: vi.fn((config: unknown): string =>
      JSON.stringify(config)
    ),
    profileUtils: vi.fn(),
    createProfileUnit: vi.fn(),
    createProfileManager: vi.fn(),
    app: vi.fn(),
    canPromptUser: vi.fn()
  })
);

vi.mock('../src/config', () => ({
  default: {
    get CONFIG_ROOT_PATH(): string {
      return mocks.configRoot;
    },
    get PROFILES_DIR_PATH(): string {
      return mocks.profilesDir;
    },
    get COOKIES_DIR_PATH(): string {
      return mocks.cookiesDir;
    },
    get PROFILES_FILE_PATH(): string {
      return mocks.profilesFile;
    },
    get getProfilePath(): string {
      return mocks.profilePath;
    },
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/utils/loggerUtils', () => ({
  LOGGER: {
    error: mocks.logError,
    warn: mocks.logWarn,
    info: mocks.logInfo
  }
}));

vi.mock('../src/utils/baseUtils', () => ({
  default: {
    exitWithMessage: mocks.exitWithMessage,
    saveFile: mocks.saveFile,
    formatConfigurationTemplate: mocks.formatConfigurationTemplate
  }
}));

vi.mock('../src/utils/profileUtils', () => ({
  default: mocks.profileUtils,
  CreateProfileUnit: mocks.createProfileUnit
}));

vi.mock('../src/utils/profileManagerUtils', () => ({
  default: {
    create: mocks.createProfileManager
  }
}));

vi.mock('../src/index', () => ({
  default: mocks.app
}));

vi.mock('../src/utils/terminalUtils', () => ({
  canPromptUser: mocks.canPromptUser
}));

type ProfileManagerLike = {
  getLastUsed: string;
  getFilePathById: (uuid: string) => string;
  delete: () => void;
};

const originalArgv: Array<string> = [...process.argv];

let tempRoot: string = '';

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-init-'));
  mocks.configRoot = join(tempRoot, 'config');
  mocks.profilesDir = join(mocks.configRoot, 'profiles');
  mocks.cookiesDir = join(mocks.configRoot, 'cookies');
  mocks.profilesFile = join(mocks.configRoot, 'profiles.json');
  mocks.profilePath = join(mocks.configRoot, 'profile.toml');
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

function createManager(filePath: string): ProfileManagerLike & {
  getLastUsed: string;
  getFilePathById: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
} {
  const manager = {
    getLastUsed: 'last-uuid',
    getFilePathById: vi.fn((): string => filePath),
    delete: vi.fn()
  };
  mocks.createProfileManager.mockReturnValue(manager);
  return manager;
}

function writeProfilesFile(): void {
  mkdirSync(mocks.configRoot, { recursive: true });
  writeFileSync(mocks.profilesFile, '{"lastUsed":"","profiles":[]}', 'utf-8');
}

describe('InitUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    process.argv = ['node', 'vitest'];
    mocks.canPromptUser.mockReset().mockReturnValue(false);
    rmSync(mocks.configRoot, { recursive: true, force: true });
  });

  afterEach((): void => {
    process.argv = [...originalArgv];
  });

  it('creates directories and writes the default profile when forced', (): void => {
    InitUtils(true);

    expect(existsSync(mocks.configRoot)).toBe(true);
    expect(existsSync(mocks.profilesDir)).toBe(true);
    expect(existsSync(mocks.cookiesDir)).toBe(true);

    const expectedConfig = {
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
    };

    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith(
      expectedConfig
    );
    expect(mocks.saveFile).toHaveBeenCalledTimes(1);
    const [savedPath, savedContent]: [string, string] =
      mocks.saveFile.mock.calls[0];
    expect(savedPath).toBe(mocks.profilePath);
    expect(JSON.parse(savedContent)).toEqual(expectedConfig);
    expect(mocks.logInfo).toHaveBeenCalledWith('T(#2)');
    expect(mocks.canPromptUser).not.toHaveBeenCalled();
    expect(mocks.createProfileManager).not.toHaveBeenCalled();
    expect(mocks.app).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it.each(['-c', '--configure-panel'])(
    'aborts when %s is passed without an interactive terminal',
    (flag: string): void => {
      process.argv = ['node', 'vitest', flag];
      writeProfilesFile();

      InitUtils();

      expect(mocks.logError).toHaveBeenCalledWith('T(#33)');
      expect(mocks.logError).toHaveBeenCalledWith('T(#34)');
      expect(mocks.exitWithMessage).toHaveBeenCalledWith(undefined, 1, 1);
      expect(mocks.createProfileManager).not.toHaveBeenCalled();
      expect(mocks.createProfileUnit).not.toHaveBeenCalled();
      expect(mocks.formatConfigurationTemplate).not.toHaveBeenCalled();
    }
  );

  it('creates missing directories and aborts when profiles do not exist without a terminal', (): void => {
    InitUtils();

    expect(existsSync(mocks.configRoot)).toBe(true);
    expect(existsSync(mocks.profilesDir)).toBe(true);
    expect(existsSync(mocks.cookiesDir)).toBe(true);
    expect(mocks.logError).toHaveBeenCalledWith('T(#33)');
    expect(mocks.logError).toHaveBeenCalledWith('T(#34)');
    expect(mocks.exitWithMessage).toHaveBeenCalledWith(undefined, 1, 1);
    expect(mocks.createProfileUnit).not.toHaveBeenCalled();
    expect(mocks.app).not.toHaveBeenCalled();
  });

  it('starts profile creation when profiles do not exist in an interactive terminal', (): void => {
    mocks.canPromptUser.mockReturnValue(true);

    InitUtils();

    expect(mocks.createProfileUnit).toHaveBeenCalledTimes(1);
    expect(mocks.createProfileUnit).toHaveBeenCalledWith();
    expect(mocks.createProfileManager).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
    expect(mocks.logError).not.toHaveBeenCalled();
  });

  it('aborts without deleting when the last used profile is missing and non-interactive', (): void => {
    writeProfilesFile();
    const manager = createManager(join(mocks.profilesDir, 'last-uuid.toml'));

    InitUtils();

    expect(manager.getFilePathById).toHaveBeenCalledWith('last-uuid');
    expect(mocks.logWarn).toHaveBeenCalledWith('T(#1)');
    expect(mocks.logInfo).toHaveBeenCalledWith('T(#2)');
    expect(manager.delete).not.toHaveBeenCalled();
    expect(mocks.createProfileUnit).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).toHaveBeenCalledWith(undefined, 1, 1);
  });

  it('deletes the stale profile and starts profile creation when interactive', (): void => {
    mocks.canPromptUser.mockReturnValue(true);
    writeProfilesFile();
    const manager = createManager(join(mocks.profilesDir, 'last-uuid.toml'));

    InitUtils();

    expect(mocks.logWarn).toHaveBeenCalledWith('T(#1)');
    expect(mocks.logInfo).toHaveBeenCalledWith('T(#2)');
    expect(manager.delete).toHaveBeenCalledTimes(1);
    expect(mocks.createProfileUnit).toHaveBeenCalledTimes(1);
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('launches the app directly when non-interactive and the profile exists', (): void => {
    writeProfilesFile();
    mkdirSync(mocks.profilesDir, { recursive: true });
    const profileFile: string = join(mocks.profilesDir, 'last-uuid.toml');
    writeFileSync(profileFile, 'host = "0.0.0.0"', 'utf-8');
    const manager = createManager(profileFile);

    InitUtils();

    expect(manager.getFilePathById).toHaveBeenCalledWith('last-uuid');
    expect(mocks.logWarn).toHaveBeenCalledWith('T(#32)');
    expect(mocks.app).toHaveBeenCalledWith('last-uuid');
    expect(mocks.profileUtils).not.toHaveBeenCalled();
    expect(mocks.createProfileUnit).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('opens the profile menu when interactive and the profile exists', (): void => {
    mocks.canPromptUser.mockReturnValue(true);
    process.argv = ['node', 'vitest', '-c'];
    writeProfilesFile();
    mkdirSync(mocks.profilesDir, { recursive: true });
    const profileFile: string = join(mocks.profilesDir, 'last-uuid.toml');
    writeFileSync(profileFile, 'host = "0.0.0.0"', 'utf-8');
    createManager(profileFile);

    InitUtils();

    expect(mocks.profileUtils).toHaveBeenCalledTimes(1);
    expect(mocks.app).not.toHaveBeenCalled();
    expect(mocks.createProfileUnit).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
    expect(mocks.logWarn).not.toHaveBeenCalledWith('T(#32)');
  });
});
