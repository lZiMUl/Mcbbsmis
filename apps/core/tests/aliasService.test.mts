import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    ALIASES_FILE_PATH: ''
  }
}));

import { EAliasAddResult } from '../src/enums/EAliasAddResult';
import AliasService from '../src/service/aliasService';

describe('AliasService', (): void => {
  let tempRoot: string;
  let filePath: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-aliases-'));
    filePath = join(tempRoot, 'config', 'aliases.json');
    mkdirSync(join(tempRoot, 'config'), { recursive: true });
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('starts empty and resolves built-in aliases', (): void => {
    const service = new AliasService(filePath);

    expect(service.list()).toEqual([]);
    expect(service.resolve('h')).toBe('help');
    expect(service.resolve('S')).toBe('send');
    expect(service.resolve('c')).toBe('config');
    expect(service.resolve('k')).toBe('keyword');
    expect(service.resolve('p')).toBe('plugin');
    expect(service.resolve('unknown')).toBeNull();
    expect(service.resolve(null)).toBeNull();
    expect(service.resolve('')).toBeNull();
  });

  it('adds, trims, persists, and resolves custom aliases', (): void => {
    const service = new AliasService(filePath);

    expect(service.add(' send ', ' oo ')).toBe(EAliasAddResult.ADDED);
    expect(service.list()).toEqual([{ alias: 'oo', command: 'send' }]);
    expect(service.resolve('oo')).toBe('send');
    expect(service.resolve('OO')).toBe('send');

    const stored: unknown = JSON.parse(
      readFileSync(filePath, { encoding: 'utf-8', flag: 'r' })
    );
    expect(stored).toEqual({ aliases: [{ alias: 'oo', command: 'send' }] });

    const reloaded = new AliasService(filePath);
    expect(reloaded.list()).toEqual([{ alias: 'oo', command: 'send' }]);
    expect(reloaded.resolve('oo')).toBe('send');
  });

  it('rejects invalid, unknown, reserved, and duplicate aliases', (): void => {
    const service = new AliasService(filePath);

    expect(service.add('', 'oo')).toBe(EAliasAddResult.INVALID);
    expect(service.add('send', '')).toBe(EAliasAddResult.INVALID);
    expect(service.add('missing', 'oo')).toBe(EAliasAddResult.UNKNOWN_COMMAND);
    expect(service.add('send', 's')).toBe(EAliasAddResult.RESERVED);
    expect(service.add('send', 'send')).toBe(EAliasAddResult.RESERVED);
    expect(service.add('send', 'oo')).toBe(EAliasAddResult.ADDED);
    expect(service.add('config', 'oo')).toBe(EAliasAddResult.DUPLICATE);
    expect(service.add('config', 'OO')).toBe(EAliasAddResult.DUPLICATE);
  });

  it('limits custom aliases to five', (): void => {
    const service = new AliasService(filePath);
    expect(service.add('send', 'a1')).toBe(EAliasAddResult.ADDED);
    expect(service.add('send', 'a2')).toBe(EAliasAddResult.ADDED);
    expect(service.add('send', 'a3')).toBe(EAliasAddResult.ADDED);
    expect(service.add('send', 'a4')).toBe(EAliasAddResult.ADDED);
    expect(service.add('send', 'a5')).toBe(EAliasAddResult.ADDED);
    expect(service.add('config', 'a6')).toBe(EAliasAddResult.LIMIT_REACHED);
    expect(service.add('send', 'a1')).toBe(EAliasAddResult.DUPLICATE);
    expect(service.list()).toHaveLength(5);
    expect(service.resolve('a6')).toBeNull();
  });

  it('removes custom aliases case-insensitively and refuses reserved ones', (): void => {
    const service = new AliasService(filePath);
    service.add('send', 'oo');

    expect(service.remove('')).toBe(false);
    expect(service.remove('s')).toBe(false);
    expect(service.remove('missing')).toBe(false);
    expect(service.remove('OO')).toBe(true);
    expect(service.remove('oo')).toBe(false);
    expect(service.list()).toEqual([]);
  });

  it('reloads state from disk', (): void => {
    const service = new AliasService(filePath);
    service.add('send', 'oo');
    service.add('config', 'cc');

    writeFileSync(
      filePath,
      JSON.stringify({ aliases: [{ alias: 'oo', command: 'config' }] }),
      { encoding: 'utf-8', flag: 'w' }
    );
    service.reload();

    expect(service.list()).toEqual([{ alias: 'oo', command: 'config' }]);
    expect(service.resolve('oo')).toBe('config');
    expect(service.resolve('cc')).toBeNull();
  });

  it('tolerates malformed state files and entries', (): void => {
    writeFileSync(filePath, '{broken', { encoding: 'utf-8', flag: 'w' });
    expect(new AliasService(filePath).list()).toEqual([]);

    writeFileSync(
      filePath,
      JSON.stringify({
        aliases: [
          { alias: '', command: 'send' },
          { alias: 'oo', command: 'missing' },
          { alias: 's', command: 'send' },
          { alias: 'oo', command: 'send' },
          { alias: 'oo', command: 'config' },
          { alias: 'cc', command: 'CONFIG' },
          'invalid'
        ]
      }),
      { encoding: 'utf-8', flag: 'w' }
    );
    expect(new AliasService(filePath).list()).toEqual([
      { alias: 'oo', command: 'send' },
      { alias: 'cc', command: 'config' }
    ]);
  });

  it('returns copies from list', (): void => {
    const service = new AliasService(filePath);
    service.add('send', 'oo');
    const listed = service.list();
    listed[0].command = 'config';
    listed.push({ alias: 'cc', command: 'config' });

    expect(service.list()).toEqual([{ alias: 'oo', command: 'send' }]);
  });
});
