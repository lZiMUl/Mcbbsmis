import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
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

const mocks = vi.hoisted(
  (): {
    axios: ReturnType<typeof vi.fn>;
    generate: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
    exitWithMessage: ReturnType<typeof vi.fn>;
    cookieDir: string;
  } => ({
    axios: vi.fn(),
    generate: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    translate: vi.fn((key: string): string => `T(${key})`),
    exitWithMessage: vi.fn(),
    cookieDir: ''
  })
);

vi.mock(
  'axios',
  async (
    importOriginal: () => Promise<typeof import('axios')>
  ): Promise<Record<string, unknown>> => {
    const actual: typeof import('axios') = await importOriginal();
    return {
      ...actual,
      default: mocks.axios
    };
  }
);

vi.mock('qrcode-terminal', () => ({
  default: {
    generate: mocks.generate
  }
}));

vi.mock('../src/config', () => ({
  default: {
    get COOKIES_DIR_PATH(): string {
      return mocks.cookieDir;
    },
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/utils/loggerUtils', () => ({
  LOGGER: {
    warn: mocks.warn,
    info: mocks.info,
    error: mocks.error
  }
}));

vi.mock('../src/utils/baseUtils', () => ({
  default: {
    exitWithMessage: mocks.exitWithMessage
  }
}));

type AuthUtilsClass = (typeof import('../src/utils/authUtils'))['default'];

let tempRoot: string = '';

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-auth-'));
  mocks.cookieDir = join(tempRoot, 'cookies');
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

async function flushMicrotasks(times: number = 6): Promise<void> {
  for (let i: number = 0; i < times; i += 1) {
    await Promise.resolve();
  }
}

async function loadAuthUtils(): Promise<AuthUtilsClass> {
  const module: typeof import('../src/utils/authUtils') =
    await import('../src/utils/authUtils');
  return module.default;
}

const QR_RESPONSE: {
  data: { data: { url: string; qrcode_key: string } };
} = {
  data: {
    data: {
      url: 'https://passport.bilibili.com/qr/abc',
      qrcode_key: 'key-1'
    }
  }
};

describe('AuthUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    vi.resetModules();
    mocks.axios.mockReset();
    rmSync(mocks.cookieDir, { recursive: true, force: true });
  });

  afterEach((): void => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('does not start login flow when a cookie already exists and keeps the singleton', async (): Promise<void> => {
    mkdirSync(mocks.cookieDir, { recursive: true });
    const cookiePath: string = join(mocks.cookieDir, 'uuid-existing.txt');
    writeFileSync(cookiePath, 'existing-cookie', 'utf-8');
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    const first: InstanceType<AuthUtilsClass> =
      AuthUtils.create('uuid-existing');
    await flushMicrotasks();

    const second: InstanceType<AuthUtilsClass> =
      AuthUtils.create('uuid-ignored');

    expect(second).toBe(first);
    expect(mocks.axios).not.toHaveBeenCalled();
    expect(mocks.generate).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
    expect(readFileSync(cookiePath, 'utf-8')).toBe('existing-cookie');
  });

  it('logs a warning and generates a QR code when the cookie is missing', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios.mockResolvedValueOnce(QR_RESPONSE);
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-new');
    await flushMicrotasks();

    expect(mocks.warn).toHaveBeenCalledWith('T(#9)');
    expect(mocks.axios).toHaveBeenCalledTimes(1);
    expect(mocks.axios.mock.calls[0][0]).toMatchObject({
      url: AuthUtils.QRCODE_URL,
      method: 'GET'
    });
    expect(mocks.axios.mock.calls[0][0].headers).toBeTruthy();
    expect(mocks.generate).toHaveBeenCalledWith(
      'https://passport.bilibili.com/qr/abc',
      'key-1'
    );
    expect(mocks.info).toHaveBeenCalledWith('T(#10)');
  });

  it('polls login status and stores the joined set-cookie header on success', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockResolvedValueOnce({ data: { data: { code: 86090 } } })
      .mockResolvedValueOnce({ data: { data: { code: 86101 } } })
      .mockResolvedValueOnce({
        data: { data: { code: 0 } },
        headers: {
          'set-cookie': ['SESSDATA=one; Path=/', 'bili_jct=two; Path=/']
        }
      });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    const instance: InstanceType<AuthUtilsClass> = AuthUtils.create('uuid-new');
    expect(AuthUtils.create('uuid-ignored')).toBe(instance);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2000);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(2);
    expect(mocks.axios.mock.calls[1][0]).toMatchObject({
      url: 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=key-1&source=main-fe-header',
      method: 'GET'
    });
    expect(mocks.info).toHaveBeenCalledWith('T(#12)');

    await vi.advanceTimersByTimeAsync(2000);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(3);
    expect(mocks.info).toHaveBeenCalledWith('T(#11)');

    await vi.advanceTimersByTimeAsync(2000);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(4);
    expect(mocks.info).toHaveBeenCalledWith('T(#13)');
    expect(mocks.warn).toHaveBeenCalledTimes(1);
    expect(mocks.warn).toHaveBeenCalledWith('T(#9)');
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();

    const cookiePath: string = join(mocks.cookieDir, 'uuid-new.txt');
    expect(existsSync(cookiePath)).toBe(true);
    expect(readFileSync(cookiePath, 'utf-8')).toBe(
      'SESSDATA=one; Path=/; bili_jct=two; Path=/'
    );

    await vi.advanceTimersByTimeAsync(4000);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(4);
  });

  it('deletes the cookie and exits on an unexpected poll code', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockResolvedValueOnce({ data: { data: { code: 999 } } });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-bad');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(2000);
    await flushMicrotasks();

    expect(mocks.error).toHaveBeenCalledWith('T(#14) 999');
    expect(mocks.exitWithMessage).toHaveBeenCalledWith();
    expect(existsSync(join(mocks.cookieDir, 'uuid-bad.txt'))).toBe(false);
  });

  it('exits when fetching the QR code fails', async (): Promise<void> => {
    mocks.axios.mockRejectedValueOnce(new Error('offline'));
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-fail');
    await flushMicrotasks();

    expect(mocks.warn).toHaveBeenCalledWith('T(#9)');
    expect(mocks.error).toHaveBeenCalledWith('T(#21)');
    expect(mocks.exitWithMessage).toHaveBeenCalledWith();
    expect(mocks.generate).not.toHaveBeenCalled();
    expect(existsSync(join(mocks.cookieDir, 'uuid-fail.txt'))).toBe(false);
  });
});
