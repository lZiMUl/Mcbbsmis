import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    KEYWORDS_FILE_PATH: ''
  }
}));

import KeywordService from '../src/service/keywordService';

describe('KeywordService', (): void => {
  let tempRoot: string;
  let filePath: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-keywords-'));
    filePath = join(tempRoot, 'config', 'keywords.json');
    mkdirSync(join(tempRoot, 'config'), { recursive: true });
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('starts empty', (): void => {
    const service = new KeywordService(filePath);

    expect(service.list()).toEqual([]);
  });

  it('adds, trims, rejects invalid or duplicate keywords, and persists', (): void => {
    const service = new KeywordService(filePath);

    expect(service.add('  hello  ', '  greet  ')).toBe(true);
    expect(service.add('', 'act')).toBe(false);
    expect(service.add('word', '   ')).toBe(false);
    expect(service.add('HELLO', 'other')).toBe(false);

    expect(service.list()).toEqual([{ keyword: 'hello', action: 'greet' }]);

    const reloaded = new KeywordService(filePath);
    expect(reloaded.list()).toEqual([{ keyword: 'hello', action: 'greet' }]);
  });

  it('returns copies from list', (): void => {
    const service = new KeywordService(filePath);
    service.add('hello', 'greet');

    const listed = service.list();
    listed.push({ keyword: 'extra', action: 'x' });
    listed[0].keyword = 'changed';

    expect(service.list()).toEqual([{ keyword: 'hello', action: 'greet' }]);
  });

  it('removes keywords case-insensitively', (): void => {
    const service = new KeywordService(filePath);
    service.add('hello', 'greet');

    expect(service.remove('missing')).toBe(false);
    expect(service.remove('   ')).toBe(false);
    expect(service.remove('HELLO')).toBe(true);
    expect(service.list()).toEqual([]);
    expect(service.remove('hello')).toBe(false);
  });

  it('matches keywords case-insensitively and returns copies', (): void => {
    const service = new KeywordService(filePath);
    service.add('Hello', 'greet');
    service.add('boom', 'explode');

    const matches = service.match('say HELLO and boom');
    expect(matches).toEqual([
      { keyword: 'Hello', action: 'greet' },
      { keyword: 'boom', action: 'explode' }
    ]);

    matches[0].keyword = 'changed';
    expect(service.match('hello')).toEqual([
      { keyword: 'Hello', action: 'greet' }
    ]);
    expect(service.match('nothing here')).toEqual([]);
  });

  it('tolerates missing or malformed files', (): void => {
    const missing = new KeywordService(join(tempRoot, 'missing.json'));
    expect(missing.list()).toEqual([]);

    writeFileSync(filePath, '{not-json', 'utf8');
    const malformed = new KeywordService(filePath);
    expect(malformed.list()).toEqual([]);

    writeFileSync(
      filePath,
      JSON.stringify({
        keywords: [
          { keyword: 'ok', action: 'act' },
          { keyword: 1, action: 'a' },
          { keyword: ' ', action: 'a' },
          { keyword: 'missing' },
          null,
          'bad',
          { keyword: 'OK', action: 'dup' }
        ]
      }),
      'utf8'
    );
    const partial = new KeywordService(filePath);
    expect(partial.list()).toEqual([{ keyword: 'ok', action: 'act' }]);

    writeFileSync(filePath, JSON.stringify({ keywords: 'bad' }), 'utf8');
    const invalid = new KeywordService(filePath);
    expect(invalid.list()).toEqual([]);
  });

  it('reloads state from disk', (): void => {
    const service = new KeywordService(filePath);
    service.add('one', 'a');

    writeFileSync(
      filePath,
      JSON.stringify({ keywords: [{ keyword: 'two', action: 'b' }] }),
      'utf8'
    );
    service.reload();

    expect(service.list()).toEqual([{ keyword: 'two', action: 'b' }]);
  });
});
