import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs';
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

const mocks = vi.hoisted(
  (): {
    getProfilePath: () => string;
    logError: ReturnType<typeof vi.fn>;
    logWarn: ReturnType<typeof vi.fn>;
    logInfo: ReturnType<typeof vi.fn>;
    logDebug: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
    init: ReturnType<typeof vi.fn>;
    reloadLanguage: ReturnType<typeof vi.fn>;
  } => ({
    getProfilePath: (): string => '',
    logError: vi.fn(),
    logWarn: vi.fn(),
    logInfo: vi.fn(),
    logDebug: vi.fn(),
    translate: vi.fn((key: string): string =>
      key === '#109' ? 'T(#109): %s' : `T(${key})`
    ),
    init: vi.fn(),
    reloadLanguage: vi.fn()
  })
);

vi.mock('../src/utils/profileManager', () => ({
  default: {
    create: (): {
      getLastUsed: () => string;
      getFilePathById: () => string;
    } => ({
      getLastUsed: (): string => 'last',
      getFilePathById: (): string => mocks.getProfilePath()
    })
  }
}));

vi.mock('../src/utils/emoji', () => ({
  default: {
    create: (): object => ({})
  }
}));

vi.mock('../src/utils/language', () => ({
  default: class MockLanguageUtils {
    public constructor() {}

    public reload(): void {
      mocks.reloadLanguage();
    }

    public translate(key: string): string {
      return mocks.translate(key);
    }
  }
}));

vi.mock('../src/utils/init', () => ({
  default: (force: boolean): void => {
    mocks.init(force);
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    error: mocks.logError,
    warn: mocks.logWarn,
    info: mocks.logInfo,
    debug: mocks.logDebug
  }
}));

import Config from '../src/config';

let tempRoot: string = '';
let profilePath: string = '';

const VALID_CONFIG: string = `[global]
host = "127.0.0.1"
port = 5700
language = "en_US"
identifier = "$"
[options]
join = true
follow = true
share = true
view = true
online = true
like = true
danmaku = true
gift = true
[bilibili]
roomid = 9329583
userid = 0
username = "lZiMUl"
[xbox]
username = "lZiMUl"
resourcePack = false
[crossPlatform]
geyser = false
floodgate = false
`;

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-config-recovery-'));
  profilePath = join(tempRoot, 'profile.toml');
  mocks.getProfilePath = (): string => profilePath;
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

beforeEach((): void => {
  vi.clearAllMocks();
  Config.CONFIG_CONTENT = void 0 as never;
  rmSync(profilePath, { force: true });
  for (const entry of readdirSync(tempRoot)) {
    rmSync(join(tempRoot, entry), { recursive: true, force: true });
  }
});

describe('Config recovery', (): void => {
  it('uses the shipped cli template package as the single version source', (): void => {
    expect(Config.APP_VERSION).toBe('1.6.0');
  });

  it('reloads a valid configuration without backing it up', (): void => {
    writeFileSync(profilePath, VALID_CONFIG, 'utf-8');

    Config.reload();

    expect(Config.CONFIG_CONTENT.global.host).toBe('127.0.0.1');
    expect(mocks.init).not.toHaveBeenCalled();
    expect(mocks.logError).not.toHaveBeenCalled();
    expect(mocks.reloadLanguage).toHaveBeenCalledTimes(1);
  });

  it('backs up an unparseable config before falling back to defaults', (): void => {
    const corrupt: string = '[global\nhost = "unterminated\n';
    writeFileSync(profilePath, corrupt, 'utf-8');

    Config.reload();

    const backups: Array<string> = readdirSync(tempRoot).filter(
      (entry: string): boolean =>
        entry.startsWith('profile.toml.') && entry.endsWith('.bak')
    );
    expect(backups).toHaveLength(1);
    expect(readFileSync(join(tempRoot, backups[0]), 'utf-8')).toBe(corrupt);
    expect(mocks.init).toHaveBeenCalledWith(true);
    expect(mocks.logError).toHaveBeenCalledTimes(2);
    expect(mocks.logError.mock.calls[0][0]).toContain('T(#7)');
    expect(mocks.logError.mock.calls[0][0]).toContain(profilePath);
    expect(mocks.logWarn.mock.calls[0][0]).toContain(backups[0]);
    expect(Config.CONFIG_CONTENT).toBe(void 0);
  });

  it('does not create a backup when the config file does not exist', (): void => {
    Config.reload();

    expect(readdirSync(tempRoot)).toEqual([]);
    expect(mocks.init).toHaveBeenCalledWith(true);
    expect(mocks.logWarn).not.toHaveBeenCalled();
  });
});
