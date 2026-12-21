import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    ALIASES_FILE_PATH: '',
    BLACKLIST_FILE_PATH: '',
    LANGUAGE: {
      translate: vi.fn((key: string): string => `translated:${key}`)
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import AliasService from '../src/service/aliasService';
import BlacklistService from '../src/service/blacklistService';
import { handleConfigCommand } from '../src/service/minecraft/configCommandHandler';

describe('handleConfigCommand', (): void => {
  let tempRoot: string;
  let service: BlacklistService;
  let aliasService: AliasService;
  let context: IChatCommandContext;
  let messages: string[];

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-config-command-'));
    service = new BlacklistService(join(tempRoot, 'blacklist.json'));
    aliasService = new AliasService(join(tempRoot, 'aliases.json'));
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

  it('shows usage for missing or unknown subcommands', (): void => {
    handleConfigCommand(null, context, service);
    handleConfigCommand('unknown', context, service);
    handleConfigCommand('danmaku unknown', context, service);
    handleConfigCommand('user add', context, service);

    expect(messages).toEqual([
      '§ctranslated:#43translated:#78',
      '§ctranslated:#43translated:#78',
      '§ctranslated:#43translated:#78',
      '§ctranslated:#43translated:#78'
    ]);
  });

  it('adds, lists, and removes danmaku blacklist entries', (): void => {
    handleConfigCommand('danmaku list', context, service);
    handleConfigCommand('danmaku add bad word', context, service);
    handleConfigCommand('danmaku add bad word', context, service);
    handleConfigCommand('danmaku list', context, service);
    handleConfigCommand('danmaku remove bad word', context, service);
    handleConfigCommand('danmaku remove bad word', context, service);

    expect(messages).toEqual([
      '§6translated:#44',
      '§atranslated:#48',
      '§6translated:#49',
      '§btranslated:#45',
      '§atranslated:#50',
      '§6translated:#51'
    ]);
    expect(service.listDanmaku()).toEqual([]);
  });

  it('manages the user blacklist and accepts aliases', (): void => {
    handleConfigCommand('user add alice', context, service);
    handleConfigCommand('users list', context, service);
    handleConfigCommand('user del alice', context, service);
    handleConfigCommand('user list', context, service);

    expect(messages).toEqual([
      '§atranslated:#52',
      '§btranslated:#47',
      '§atranslated:#54',
      '§6translated:#46'
    ]);
    expect(service.listUsers()).toEqual([]);
  });

  it('reports errors raised by the blacklist service', (): void => {
    const failing = {
      listDanmaku: (): string[] => {
        throw new Error('disk full');
      }
    } as unknown as BlacklistService;

    handleConfigCommand('danmaku list', context, failing);

    expect(messages).toEqual(['§ctranslated:#56']);
  });

  it('adds, lists, and removes custom aliases', (): void => {
    handleConfigCommand('alias list', context, service, aliasService);
    handleConfigCommand('alias add send oo', context, service, aliasService);
    handleConfigCommand('alias list', context, service, aliasService);
    handleConfigCommand('alias remove oo', context, service, aliasService);
    handleConfigCommand('alias list', context, service, aliasService);

    expect(messages).toEqual([
      '§6translated:#68',
      '§atranslated:#70',
      '§btranslated:#69',
      '§atranslated:#72',
      '§6translated:#68'
    ]);
    expect(aliasService.list()).toEqual([]);
  });

  it('reports invalid, duplicate, unknown, and reserved aliases', (): void => {
    handleConfigCommand('alias add send oo', context, service, aliasService);
    handleConfigCommand('alias add send oo', context, service, aliasService);
    handleConfigCommand('alias add missing oo', context, service, aliasService);
    handleConfigCommand('alias add send s', context, service, aliasService);
    handleConfigCommand('alias add send', context, service, aliasService);
    handleConfigCommand('alias unknown', context, service, aliasService);
    handleConfigCommand('alias delete oo', context, service, aliasService);
    handleConfigCommand('alias remove missing', context, service, aliasService);

    expect(messages).toEqual([
      '§atranslated:#70',
      '§6translated:#71',
      '§6translated:#74',
      '§6translated:#75',
      '§ctranslated:#67translated:#78',
      '§ctranslated:#67translated:#78',
      '§ctranslated:#67translated:#78',
      '§6translated:#73'
    ]);
  });

  it('reports when the custom alias limit is reached', (): void => {
    handleConfigCommand('alias add send a1', context, service, aliasService);
    handleConfigCommand('alias add send a2', context, service, aliasService);
    handleConfigCommand('alias add send a3', context, service, aliasService);
    handleConfigCommand('alias add send a4', context, service, aliasService);
    handleConfigCommand('alias add send a5', context, service, aliasService);
    handleConfigCommand('alias add config a6', context, service, aliasService);

    expect(messages).toEqual([
      '§atranslated:#70',
      '§atranslated:#70',
      '§atranslated:#70',
      '§atranslated:#70',
      '§atranslated:#70',
      '§6translated:#77'
    ]);
    expect(aliasService.list()).toHaveLength(5);
  });

  it('reports errors raised by the alias service', (): void => {
    const failing = {
      list: (): never => {
        throw new Error('disk full');
      }
    } as unknown as AliasService;

    handleConfigCommand('alias list', context, service, failing);

    expect(messages).toEqual(['§ctranslated:#56']);
  });
});
