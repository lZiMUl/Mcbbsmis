import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync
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

import CookieUtils from '../src/utils/cookieUtils';

const mocks = vi.hoisted((): { defaultDir: string } => ({
  defaultDir: ''
}));

vi.mock('../src/config', () => ({
  default: {
    get COOKIES_DIR_PATH(): string {
      return mocks.defaultDir;
    }
  }
}));

let tempRoot: string = '';

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-cookies-'));
  mocks.defaultDir = join(tempRoot, 'default-cookies');
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

describe('CookieUtils', (): void => {
  let cookiesDir: string = '';

  beforeEach((): void => {
    cookiesDir = join(tempRoot, `cookies-${Date.now()}-${Math.random()}`);
  });

  it('creates the cookie directory recursively on construction', (): void => {
    const nestedDir: string = join(cookiesDir, 'nested', 'deep');
    const cookies: CookieUtils = new CookieUtils(nestedDir);

    expect(existsSync(nestedDir)).toBe(true);
    expect(cookies.has('missing')).toBe(false);
  });

  it('uses COOKIES_DIR_PATH from Config by default', (): void => {
    const cookies: CookieUtils = new CookieUtils();

    expect(existsSync(mocks.defaultDir)).toBe(true);
    cookies.set('default-uuid', 'default-cookie');
    expect(existsSync(join(mocks.defaultDir, 'default-uuid.txt'))).toBe(true);
    expect(cookies.get('default-uuid')).toBe('default-cookie');
    cookies.delete('default-uuid');
    expect(cookies.has('default-uuid')).toBe(false);
  });

  it('supports set, has, get and delete for a uuid', (): void => {
    const cookies: CookieUtils = new CookieUtils(cookiesDir);
    const value: string = 'SESSDATA=abc; bili_jct=def; token=a=b=c';

    expect(cookies.has('user-1')).toBe(false);

    cookies.set('user-1', value);

    expect(cookies.has('user-1')).toBe(true);
    expect(cookies.get('user-1')).toBe(value);
    expect(readFileSync(join(cookiesDir, 'user-1.txt'), 'utf-8')).toBe(value);

    cookies.set('user-1', 'updated');
    expect(cookies.get('user-1')).toBe('updated');

    cookies.delete('user-1');

    expect(cookies.has('user-1')).toBe(false);
    expect(existsSync(join(cookiesDir, 'user-1.txt'))).toBe(false);
    expect((): string => cookies.get('user-1')).toThrow();
  });

  it('keeps different uuids independent', (): void => {
    const cookies: CookieUtils = new CookieUtils(cookiesDir);

    cookies.set('uuid-a', 'cookie-a');
    cookies.set('uuid-b', 'cookie-b');

    expect(cookies.get('uuid-a')).toBe('cookie-a');
    expect(cookies.get('uuid-b')).toBe('cookie-b');

    cookies.delete('uuid-a');

    expect(cookies.has('uuid-a')).toBe(false);
    expect(cookies.has('uuid-b')).toBe(true);
    expect(cookies.get('uuid-b')).toBe('cookie-b');
  });

  it('does not throw when deleting a missing cookie', (): void => {
    const cookies: CookieUtils = new CookieUtils(cookiesDir);

    expect((): void => cookies.delete('does-not-exist')).not.toThrow();
  });

  it('does not fail when the cookie directory already exists', (): void => {
    mkdirSync(cookiesDir, { recursive: true });

    expect((): CookieUtils => new CookieUtils(cookiesDir)).not.toThrow();
  });
});
