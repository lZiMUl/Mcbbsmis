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

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { root: string } => ({
  root: ''
}));

vi.mock('../src/config', () => ({
  default: {
    get APP_UUID(): string {
      return 'default-uuid';
    },
    get PROFILES_DIR_PATH(): string {
      return join(mocks.root, 'profiles');
    },
    get PROFILES_FILE_PATH(): string {
      throw new Error('ProfileManager must not read Config.PROFILES_FILE_PATH');
    },
    get COOKIES_DIR_PATH(): string {
      return join(mocks.root, 'cookies');
    }
  }
}));

type ProfileManagerConstructor =
  (typeof import('../src/utils/profileManager'))['default'];

const ProfileManager: ProfileManagerConstructor = (
  await import('../src/utils/profileManager')
).default;

let tempRoot: string = '';
let manager: InstanceType<ProfileManagerConstructor>;

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-profile-'));
  mocks.root = tempRoot;
  mkdirSync(join(tempRoot, 'profiles'), { recursive: true });
  mkdirSync(join(tempRoot, 'cookies'), { recursive: true });
  writeFileSync(
    join(tempRoot, 'profiles.json'),
    JSON.stringify({
      lastUsed: 'missing-uuid',
      profiles: [
        { name: 'Missing', uuid: 'missing-uuid', createTime: 1 },
        { name: 'Keep', uuid: 'keep-uuid', createTime: 2 }
      ]
    }),
    'utf-8'
  );
  writeFileSync(join(tempRoot, 'profiles', 'keep-uuid.toml'), 'keep', 'utf-8');
  writeFileSync(
    join(tempRoot, 'cookies', 'missing-uuid.txt'),
    'cookie',
    'utf-8'
  );
  manager = ProfileManager.create();
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

describe('ProfileManager', (): void => {
  it('should only delete the selected profile instead of the config directory', (): void => {
    manager.delete();

    expect(existsSync(join(tempRoot, 'profiles', 'keep-uuid.toml'))).toBe(true);
    expect(existsSync(join(tempRoot, 'profiles.json'))).toBe(true);
    expect(existsSync(join(tempRoot, 'cookies', 'missing-uuid.txt'))).toBe(
      false
    );

    const saved: {
      lastUsed: string;
      profiles: Array<{ uuid: string }>;
    } = JSON.parse(readFileSync(join(tempRoot, 'profiles.json'), 'utf-8')) as {
      lastUsed: string;
      profiles: Array<{ uuid: string }>;
    };

    expect(saved.profiles.map((profile): string => profile.uuid)).toEqual([
      'keep-uuid'
    ]);
    expect(saved.lastUsed).toBe('');
  });
});
