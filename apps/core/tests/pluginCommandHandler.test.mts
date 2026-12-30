import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    translate: ReturnType<typeof vi.fn>;
  } => ({
    translate: vi.fn((key: string): string => key)
  })
);

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import type { IPluginRecord } from '../src/interfaces/IPluginRecord';
import { EPluginStatus } from '../src/enums/EPluginStatus';
import { handlePluginCommand } from '../src/service/minecraft/pluginCommandHandler';
import PluginLoaderService from '../src/service/pluginLoaderService';
import ToolService from '../src/service/toolService';

const translations: Record<string, string> = {
  '35': 'usage',
  '36': 'reloaded:%s,%s,%s,%s',
  '37': 'empty',
  '38': 'plugins:%s:%s',
  '39': 'disabled:%s',
  '40': 'enabled:%s',
  '41': 'missing:%s',
  '42': 'failed:%s',
  '78': ' (suffix)'
};

describe('handlePluginCommand', (): void => {
  let tempRoot: string;
  let loader: PluginLoaderService;
  let sentMessages: string[];
  let context: IChatCommandContext;

  beforeEach(async (): Promise<void> => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-plugin-command-'));
    const pluginsDirectory: string = join(tempRoot, 'plugins');
    const pluginDirectory: string = join(pluginsDirectory, 'demo');
    mkdirSync(pluginDirectory, { recursive: true });
    writeFileSync(
      join(pluginDirectory, 'manifest.json'),
      JSON.stringify({
        id: 'demo',
        name: 'demo',
        version: [1, 0, 0],
        description: 'Demo plugin'
      }),
      'utf8'
    );
    writeFileSync(
      join(pluginDirectory, 'index.ts'),
      `module.exports = {
  Plugin: class Plugin {
    constructor() {
      this.tools = [{ name: 'demo.tool', execute() { return 'ok'; } }];
    }
  }
};`,
      'utf8'
    );
    loader = new PluginLoaderService(
      pluginsDirectory,
      join(tempRoot, 'config', 'plugins.json'),
      new ToolService()
    );
    await loader.reload();
    sentMessages = [];
    context = {
      resourcePack: false,
      sendMessage: vi.fn((message: string): void => {
        sentMessages.push(message);
      })
    };
    mocks.translate.mockImplementation(
      (key: string): string => translations[key] ?? key
    );
    mocks.translate.mockClear();
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('handles reload, list, disable, and enable commands', async (): Promise<void> => {
    await handlePluginCommand('reload', context, loader);
    await handlePluginCommand('list', context, loader);
    await handlePluginCommand('disabled demo', context, loader);

    const disabledRecord: IPluginRecord | undefined = loader
      .list()
      .find((plugin: IPluginRecord): boolean => plugin.name === 'demo');
    expect(disabledRecord?.status).toBe(EPluginStatus.DISABLED);
    await handlePluginCommand('enabled demo', context, loader);

    expect(sentMessages).toEqual([
      '§9Plugin §2reloaded:§b1§2,§b1§2,§b0§2,§b0§2',
      '§9Plugin §3plugins:§e1§3:§edemo@1.0.0 [enabled]§3',
      '§9Plugin §5disabled:§bdemo§5',
      '§9Plugin §fenabled:§edemo§f'
    ]);
  });

  it('supports aliases and reports usage or missing plugins', async (): Promise<void> => {
    await handlePluginCommand('disable demo', context, loader);
    await handlePluginCommand('enable demo', context, loader);
    await handlePluginCommand('disabled', context, loader);
    await handlePluginCommand('enabled unknown', context, loader);
    await handlePluginCommand('unknown', context, loader);
    await handlePluginCommand(null, context, loader);

    expect(sentMessages).toEqual([
      '§9Plugin §5disabled:§bdemo§5',
      '§9Plugin §fenabled:§edemo§f',
      '§9Plugin §cusage (suffix)',
      '§9Plugin §cmissing:§eunknown§c',
      '§9Plugin §cusage (suffix)',
      '§9Plugin §cusage (suffix)'
    ]);
  });

  it('reports empty plugin lists', async (): Promise<void> => {
    const emptyLoader: PluginLoaderService = new PluginLoaderService(
      join(tempRoot, 'missing-plugins'),
      join(tempRoot, 'config', 'empty.json'),
      new ToolService()
    );
    await emptyLoader.reload();

    await handlePluginCommand('list', context, emptyLoader);

    expect(sentMessages).toEqual(['§9Plugin §3empty']);
  });
});
