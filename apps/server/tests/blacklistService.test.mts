import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    BLACKLIST_FILE_PATH: ''
  }
}));

import BlacklistService from '../src/service/blacklistService';

describe('BlacklistService', (): void => {
  let tempRoot: string;
  let filePath: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-blacklist-'));
    filePath = join(tempRoot, 'config', 'blacklist.json');
    mkdirSync(join(tempRoot, 'config'), { recursive: true });
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('adds, lists, removes, and persists blacklist entries', (): void => {
    const service = new BlacklistService(filePath);

    expect(service.listDanmaku()).toEqual([]);
    expect(service.addDanmaku('bad word')).toBe(true);
    expect(service.addDanmaku('  bad word  ')).toBe(false);
    expect(service.addUser('spammer')).toBe(true);
    expect(service.addUser('SPAMMER')).toBe(false);

    expect(service.listDanmaku()).toEqual(['bad word']);
    expect(service.listUsers()).toEqual(['spammer']);

    const reloaded = new BlacklistService(filePath);
    expect(reloaded.listDanmaku()).toEqual(['bad word']);
    expect(reloaded.listUsers()).toEqual(['spammer']);

    expect(reloaded.removeDanmaku('BAD WORD')).toBe(true);
    expect(reloaded.removeDanmaku('missing')).toBe(false);
    expect(reloaded.removeUser('spammer')).toBe(true);
    expect(reloaded.removeUser('spammer')).toBe(false);
    expect(reloaded.listDanmaku()).toEqual([]);
    expect(reloaded.listUsers()).toEqual([]);
  });

  it('matches danmaku keywords and users case-insensitively', (): void => {
    const service = new BlacklistService(filePath);
    service.addDanmaku('Ad');
    service.addUser('Alice');

    expect(service.isDanmakuBlocked('this has an ad inside')).toBe(true);
    expect(service.isDanmakuBlocked('clean message')).toBe(false);
    expect(service.isUserBlocked('alice')).toBe(true);
    expect(service.isUserBlocked('  ALICE  ')).toBe(true);
    expect(service.isUserBlocked('bob')).toBe(false);
  });

  it('tolerates missing or malformed files', (): void => {
    const missing = new BlacklistService(join(tempRoot, 'missing.json'));
    expect(missing.listDanmaku()).toEqual([]);

    writeFileSync(filePath, '{not-json', 'utf8');
    const malformed = new BlacklistService(filePath);
    expect(malformed.listDanmaku()).toEqual([]);
    expect(malformed.listUsers()).toEqual([]);

    writeFileSync(
      filePath,
      JSON.stringify({ danmaku: ['ok', 1, ' '], users: 'bad' }),
      'utf8'
    );
    const partial = new BlacklistService(filePath);
    expect(partial.listDanmaku()).toEqual(['ok']);
    expect(partial.listUsers()).toEqual([]);
  });

  it('reloads state from disk', (): void => {
    const service = new BlacklistService(filePath);
    service.addDanmaku('one');

    writeFileSync(
      filePath,
      JSON.stringify({ danmaku: ['two'], users: ['alice'] }),
      'utf8'
    );
    service.reload();

    expect(service.listDanmaku()).toEqual(['two']);
    expect(service.listUsers()).toEqual(['alice']);
  });
});
