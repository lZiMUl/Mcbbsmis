import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    BLACKLIST_FILE_PATH: '',
    LANGUAGE: {
      translate: vi.fn((key: string): string => `translated:${key}`)
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import BlacklistService from '../src/service/blacklistService';
import { handleConfigCommand } from '../src/service/minecraft/configCommandHandler';

describe('handleConfigCommand', (): void => {
  let tempRoot: string;
  let service: BlacklistService;
  let context: IChatCommandContext;
  let messages: string[];

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-config-command-'));
    service = new BlacklistService(join(tempRoot, 'blacklist.json'));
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
      'translated:#43',
      'translated:#43',
      'translated:#43',
      'translated:#43'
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
      'translated:#44',
      'translated:#48',
      'translated:#49',
      'translated:#45',
      'translated:#50',
      'translated:#51'
    ]);
    expect(service.listDanmaku()).toEqual([]);
  });

  it('manages the user blacklist and accepts aliases', (): void => {
    handleConfigCommand('user add alice', context, service);
    handleConfigCommand('users list', context, service);
    handleConfigCommand('user del alice', context, service);
    handleConfigCommand('user list', context, service);

    expect(messages).toEqual([
      'translated:#52',
      'translated:#47',
      'translated:#54',
      'translated:#46'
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

    expect(messages).toEqual(['translated:#56']);
  });
});
