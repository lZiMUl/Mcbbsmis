import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

const mocks = vi.hoisted((): { error: ReturnType<typeof vi.fn> } => ({
  error: vi.fn()
}));

vi.mock('../src/utils/loggerUtils', () => ({
  LOGGER: {
    error: mocks.error
  }
}));

type EmojiUtilsClass = (typeof import('../src/utils/emojiUtils'))['default'];

let tempRoot: string = '';

beforeAll((): void => {
  tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-emoji-'));
});

afterAll((): void => {
  rmSync(tempRoot, { recursive: true, force: true });
});

async function loadEmojiUtils(): Promise<EmojiUtilsClass> {
  const module: typeof import('../src/utils/emojiUtils') =
    await import('../src/utils/emojiUtils');
  return module.default;
}

function writeEmojiFile(name: string, content: string): string {
  const path: string = join(tempRoot, name);
  writeFileSync(path, content, 'utf-8');
  return path;
}

describe('EmojiUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it('maps emoji names and codes in both directions', async (): Promise<void> => {
    const path: string = writeEmojiFile(
      'valid.json',
      JSON.stringify([
        { name: 'smile', code: '[smile]' },
        { name: 'heart', code: '[heart]' }
      ])
    );
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();
    const emojis: InstanceType<EmojiUtilsClass> = EmojiUtils.create(path);

    expect(emojis.getCodeByName('smile')).toBe('[smile]');
    expect(emojis.getCodeByName('heart')).toBe('[heart]');
    expect(emojis.getNameByCode('[smile]')).toBe('smile');
    expect(emojis.getNameByCode('[heart]')).toBe('heart');
  });

  it('returns the input unchanged when no mapping exists', async (): Promise<void> => {
    const path: string = writeEmojiFile(
      'valid.json',
      JSON.stringify([{ name: 'smile', code: '[smile]' }])
    );
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();
    const emojis: InstanceType<EmojiUtilsClass> = EmojiUtils.create(path);

    expect(emojis.getCodeByName('unknown')).toBe('unknown');
    expect(emojis.getNameByCode('[unknown]')).toBe('[unknown]');
  });

  it('creates a singleton per module instance', async (): Promise<void> => {
    const firstPath: string = writeEmojiFile(
      'first.json',
      JSON.stringify([{ name: 'first', code: '[first]' }])
    );
    const secondPath: string = writeEmojiFile(
      'second.json',
      JSON.stringify([{ name: 'second', code: '[second]' }])
    );
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();

    const first: InstanceType<EmojiUtilsClass> = EmojiUtils.create(firstPath);
    const second: InstanceType<EmojiUtilsClass> = EmojiUtils.create(secondPath);

    expect(second).toBe(first);
    expect(first.getCodeByName('first')).toBe('[first]');
    expect(first.getCodeByName('second')).toBe('second');
  });

  it('logs an error and falls back when the file is missing', async (): Promise<void> => {
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();
    const emojis: InstanceType<EmojiUtilsClass> = EmojiUtils.create(
      join(tempRoot, 'missing.json')
    );

    expect(mocks.error).toHaveBeenCalledTimes(1);
    expect(mocks.error.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(emojis.getCodeByName('smile')).toBe('smile');
    expect(emojis.getNameByCode('[smile]')).toBe('[smile]');
  });

  it('logs an error and falls back when the JSON is invalid', async (): Promise<void> => {
    const path: string = writeEmojiFile('invalid.json', '{not-json');
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();
    const emojis: InstanceType<EmojiUtilsClass> = EmojiUtils.create(path);

    expect(mocks.error).toHaveBeenCalledTimes(1);
    expect(mocks.error.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(emojis.getCodeByName('smile')).toBe('smile');
    expect(emojis.getNameByCode('[smile]')).toBe('[smile]');
  });

  it('handles an empty emoji list without errors', async (): Promise<void> => {
    const path: string = writeEmojiFile('empty.json', '[]');
    const EmojiUtils: EmojiUtilsClass = await loadEmojiUtils();
    const emojis: InstanceType<EmojiUtilsClass> = EmojiUtils.create(path);

    expect(mocks.error).not.toHaveBeenCalled();
    expect(emojis.getCodeByName('smile')).toBe('smile');
  });
});
