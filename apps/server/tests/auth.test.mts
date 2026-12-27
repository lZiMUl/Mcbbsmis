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
    translate: vi.fn((key: string): string => {
      if (key === '#114') {
        return 'T(#114) %s: %s';
      }
      if (key === '#115') {
        return 'T(#115) (%s/%s): %s';
      }
      if (key === '#116') {
        return 'T(#116): %s';
      }
      if (key === '#117') {
        return 'T(#117): %s';
      }
      return `T(${key})`;
    }),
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

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    warn: mocks.warn,
    info: mocks.info,
    error: mocks.error
  }
}));

vi.mock('../src/utils/base', () => ({
  default: {
    exitWithMessage: mocks.exitWithMessage
  }
}));

type AuthUtilsClass = (typeof import('../src/utils/auth'))['default'];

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
  const module: typeof import('../src/utils/auth') =
    await import('../src/utils/auth');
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

    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(2);
    expect(mocks.axios.mock.calls[1][0]).toMatchObject({
      url: 'https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=key-1&source=main-fe-header',
      method: 'GET'
    });
    expect(mocks.info).toHaveBeenCalledWith('T(#12)');

    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(3);
    expect(mocks.info).toHaveBeenCalledWith('T(#11)');

    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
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
    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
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

  it('sends a request timeout on QR and poll requests', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockResolvedValueOnce({ data: { data: { code: 86090 } } });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-timeout');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.axios.mock.calls[0][0]).toMatchObject({
      timeout: AuthUtils.REQUEST_TIMEOUT_MS
    });
    expect(mocks.axios.mock.calls[1][0]).toMatchObject({
      timeout: AuthUtils.REQUEST_TIMEOUT_MS
    });
    expect(AuthUtils.REQUEST_TIMEOUT_MS).toBeGreaterThan(0);
  });

  it('logs a warning and keeps polling after a single poll failure', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockRejectedValueOnce(new Error('ECONNRESET'))
      .mockResolvedValueOnce({ data: { data: { code: 86101 } } });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-retry');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(2);
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('ECONNRESET')
    );
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.axios).toHaveBeenCalledTimes(3);
    expect(mocks.info).toHaveBeenCalledWith('T(#11)');
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('stops polling and exits after consecutive poll failures', async (): Promise<void> => {
    vi.useFakeTimers();
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();
    mocks.axios.mockResolvedValueOnce(QR_RESPONSE);
    for (
      let i: number = 0;
      i < AuthUtils.MAX_CONSECUTIVE_POLL_FAILURES;
      i += 1
    ) {
      mocks.axios.mockRejectedValueOnce(new Error('offline'));
    }

    AuthUtils.create('uuid-down');
    await flushMicrotasks();

    for (
      let i: number = 0;
      i < AuthUtils.MAX_CONSECUTIVE_POLL_FAILURES;
      i += 1
    ) {
      await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
      await flushMicrotasks();
    }

    expect(mocks.axios).toHaveBeenCalledTimes(
      1 + AuthUtils.MAX_CONSECUTIVE_POLL_FAILURES
    );
    expect(mocks.warn).toHaveBeenCalledTimes(
      AuthUtils.MAX_CONSECUTIVE_POLL_FAILURES
    );
    expect(mocks.error).toHaveBeenCalledWith(
      expect.stringContaining('offline')
    );
    expect(mocks.exitWithMessage).toHaveBeenCalledTimes(1);
    expect(existsSync(join(mocks.cookieDir, 'uuid-down.txt'))).toBe(false);

    await vi.advanceTimersByTimeAsync(10000);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(
      1 + AuthUtils.MAX_CONSECUTIVE_POLL_FAILURES
    );
  });

  it('does not overlap poll requests while a slow request is in flight', async (): Promise<void> => {
    vi.useFakeTimers();
    let resolvePoll: ((value: unknown) => void) | undefined;
    const slowPoll: Promise<unknown> = new Promise(
      (resolve: (value: unknown) => void): void => {
        resolvePoll = resolve;
      }
    );
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockReturnValueOnce(slowPoll)
      .mockResolvedValueOnce({
        data: { data: { code: 0 } },
        headers: { 'set-cookie': ['SESSDATA=x; Path=/'] }
      });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-slow');
    await flushMicrotasks();

    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(8000);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);

    resolvePoll?.({ data: { data: { code: 86101 } } });
    await flushMicrotasks();
    expect(mocks.info).toHaveBeenCalledWith('T(#11)');

    await vi.advanceTimersByTimeAsync(1999);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(3);
  });

  it('clears the poll timer on success and expiry', async (): Promise<void> => {
    vi.useFakeTimers();
    mocks.axios.mockResolvedValueOnce(QR_RESPONSE).mockResolvedValueOnce({
      data: { data: { code: 0 } },
      headers: { 'set-cookie': ['SESSDATA=x; Path=/'] }
    });
    const AuthUtils: AuthUtilsClass = await loadAuthUtils();

    AuthUtils.create('uuid-success');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(10000);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);

    vi.resetModules();
    mocks.axios.mockReset();
    mocks.axios
      .mockResolvedValueOnce(QR_RESPONSE)
      .mockResolvedValueOnce({ data: { data: { code: 86038 } } });
    const SecondAuthUtils: AuthUtilsClass = await loadAuthUtils();
    SecondAuthUtils.create('uuid-expired');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(AuthUtils.POLL_INTERVAL_MS);
    await flushMicrotasks();

    expect(mocks.exitWithMessage).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(10000);
    await flushMicrotasks();
    expect(mocks.axios).toHaveBeenCalledTimes(2);
  });
});
