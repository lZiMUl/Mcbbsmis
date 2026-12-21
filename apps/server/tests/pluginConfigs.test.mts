import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { get: ReturnType<typeof vi.fn> } => ({
  get: vi.fn((root: string, key: string): string => `${root}.${key}`)
}));

vi.mock('../src/config', () => ({
  default: {
    BLACKLIST_FILE_PATH: '',
    get: mocks.get
  }
}));

import type { IPluginConfigs } from '../src/interfaces/IPluginConfigs';
import BlacklistService from '../src/service/blacklistService';
import { createPluginConfigsApi } from '../src/service/plugin/pluginConfigs';

describe('createPluginConfigsApi', (): void => {
  let tempRoot: string;
  let blacklist: BlacklistService;
  let configs: IPluginConfigs;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-plugin-configs-'));
    blacklist = new BlacklistService(join(tempRoot, 'blacklist.json'));
    configs = createPluginConfigsApi(blacklist);
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('reads profile configuration values', (): void => {
    expect(configs.get('bilibili', 'roomid')).toBe('bilibili.roomid');
    expect(mocks.get).toHaveBeenCalledWith('bilibili', 'roomid');
  });

  it('exposes danmaku blacklist operations', (): void => {
    expect(configs.danmaku.add('ad')).toBe(true);
    expect(configs.danmaku.list()).toEqual(['ad']);
    expect(configs.danmaku.isBlocked('an ad here')).toBe(true);
    expect(configs.danmaku.remove('ad')).toBe(true);
  });

  it('exposes user blacklist operations', (): void => {
    expect(configs.user.add('alice')).toBe(true);
    expect(configs.user.list()).toEqual(['alice']);
    expect(configs.user.isBlocked('Alice')).toBe(true);
    expect(configs.user.remove('alice')).toBe(true);
  });
});
