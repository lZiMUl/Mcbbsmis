import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    KEYWORDS_FILE_PATH: '',
    LANGUAGE: {
      translate: vi.fn((key: string): string => `translated:${key}`)
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import KeywordService from '../src/service/keywordService';
import { handleKeywordCommand } from '../src/service/minecraft/keywordCommandHandler';

describe('handleKeywordCommand', (): void => {
  let tempRoot: string;
  let service: KeywordService;
  let context: IChatCommandContext;
  let messages: string[];

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-keyword-command-'));
    service = new KeywordService(join(tempRoot, 'keywords.json'));
    messages = [];
    context = {
      resourcePack: false,
      sendMessage: vi.fn((content: string): void => {
        messages.push(content);
      })
    };
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('shows usage for empty content and unknown subcommands', (): void => {
    handleKeywordCommand('', context, service);
    handleKeywordCommand('unknown', context, service);
    handleKeywordCommand('add', context, service);
    handleKeywordCommand('add onlykeyword', context, service);
    handleKeywordCommand('remove', context, service);

    expect(messages).toEqual([
      '§9Keyword §ctranslated:#59translated:#78',
      '§9Keyword §ctranslated:#59translated:#78',
      '§9Keyword §ctranslated:#59translated:#78',
      '§9Keyword §ctranslated:#59translated:#78',
      '§9Keyword §ctranslated:#59translated:#78'
    ]);
  });

  it('lists empty and populated keywords', (): void => {
    handleKeywordCommand('list', context, service);
    handleKeywordCommand('add hello say hi', context, service);
    handleKeywordCommand('add boom explode', context, service);
    handleKeywordCommand('list', context, service);

    expect(messages).toEqual([
      '§9Keyword §9translated:#60',
      '§9Keyword §atranslated:#62',
      '§9Keyword §atranslated:#62',
      '§9Keyword §9translated:#61'
    ]);
    expect(service.list()).toEqual([
      { keyword: 'hello', action: 'say hi' },
      { keyword: 'boom', action: 'explode' }
    ]);
  });

  it('adds and rejects duplicate keywords', (): void => {
    handleKeywordCommand('add Hello greet', context, service);
    handleKeywordCommand('add hello other', context, service);

    expect(messages).toEqual([
      '§9Keyword §atranslated:#62',
      '§9Keyword §atranslated:#63'
    ]);
  });

  it('removes keywords with aliases and reports missing ones', (): void => {
    handleKeywordCommand('add hello greet', context, service);
    handleKeywordCommand('remove hello', context, service);
    handleKeywordCommand('del hello', context, service);
    handleKeywordCommand('add world greet', context, service);
    handleKeywordCommand('delete world', context, service);

    expect(messages).toEqual([
      '§9Keyword §atranslated:#62',
      '§9Keyword §etranslated:#64',
      '§9Keyword §etranslated:#65',
      '§9Keyword §atranslated:#62',
      '§9Keyword §etranslated:#64'
    ]);
  });

  it('reports errors raised by the keyword service', (): void => {
    const failing = {
      list: (): never => {
        throw new Error('disk full');
      }
    } as unknown as KeywordService;

    handleKeywordCommand('list', context, failing);

    expect(messages).toEqual(['§9Keyword §ctranslated:#66']);
  });
});
