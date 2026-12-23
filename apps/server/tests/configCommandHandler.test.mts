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
      '§9Config §ctranslated:#43translated:#78',
      '§9Config §ctranslated:#43translated:#78',
      '§9Config §ctranslated:#43translated:#78',
      '§9Config §ctranslated:#43translated:#78'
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
      '§9Config §6translated:#44',
      '§9Config §6translated:#48',
      '§9Config §6translated:#49',
      '§9Config §6translated:#45',
      '§9Config §6translated:#50',
      '§9Config §6translated:#51'
    ]);
    expect(service.listDanmaku()).toEqual([]);
  });

  it('manages the user blacklist and accepts aliases', (): void => {
    handleConfigCommand('user add alice', context, service);
    handleConfigCommand('users list', context, service);
    handleConfigCommand('user del alice', context, service);
    handleConfigCommand('user list', context, service);

    expect(messages).toEqual([
      '§9Config §btranslated:#52',
      '§9Config §btranslated:#47',
      '§9Config §btranslated:#54',
      '§9Config §btranslated:#46'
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

    expect(messages).toEqual(['§9Config §ctranslated:#56']);
  });

  it('adds, lists, and removes custom aliases', (): void => {
    handleConfigCommand('alias list', context, service, aliasService);
    handleConfigCommand('alias add send oo', context, service, aliasService);
    handleConfigCommand('alias list', context, service, aliasService);
    handleConfigCommand('alias remove oo', context, service, aliasService);
    handleConfigCommand('alias list', context, service, aliasService);

    expect(messages).toEqual([
      '§9Alias §dtranslated:#68',
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#69',
      '§9Alias §dtranslated:#72',
      '§9Alias §dtranslated:#68'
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
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#71',
      '§9Alias §dtranslated:#74',
      '§9Alias §dtranslated:#75',
      '§9Alias §ctranslated:#67translated:#78',
      '§9Alias §ctranslated:#67translated:#78',
      '§9Alias §ctranslated:#67translated:#78',
      '§9Alias §dtranslated:#73'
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
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#70',
      '§9Alias §dtranslated:#77'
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

    expect(messages).toEqual(['§9Alias §ctranslated:#56']);
  });
});
