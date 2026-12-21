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
    PLUGINS_DIR_PATH: '',
    PLUGINS_STATE_FILE_PATH: '',
    LANGUAGE: {
      translate: (key: string): string => key
    }
  }
}));

import { EPluginStatus } from '../src/enums/EPluginStatus';
import type { IPluginRecord } from '../src/interfaces/IPluginRecord';
import type { IPluginReloadResult } from '../src/interfaces/IPluginReloadResult';
import type { IPluginToolInfo } from '../src/interfaces/IPluginToolInfo';
import PluginLoaderService from '../src/service/pluginLoaderService';
import ToolService from '../src/service/toolService';

function writePlugin(
  pluginDirectory: string,
  manifest: Record<string, unknown>,
  source: string
): void {
  mkdirSync(pluginDirectory, { recursive: true });
  writeFileSync(
    join(pluginDirectory, 'manifest.json'),
    JSON.stringify(manifest),
    'utf8'
  );
  writeFileSync(join(pluginDirectory, 'index.js'), source, 'utf8');
}

describe('PluginLoaderService', (): void => {
  let tempRoot: string;
  let pluginsDirectory: string;
  let stateFilePath: string;
  let events: string[];

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-plugin-loader-'));
    pluginsDirectory = join(tempRoot, 'plugins');
    stateFilePath = join(tempRoot, 'config', 'plugins.json');
    events = [];
    (globalThis as unknown as Record<string, unknown>).__mcbbsmisPluginEvents =
      events;
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
    delete (globalThis as unknown as Record<string, unknown>)
      .__mcbbsmisPluginEvents;
  });

  it('loads plugins, runs lifecycle hooks, and persists disabled state', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'demo'),
      {
        name: 'demo',
        version: [1, 2, 3],
        description: 'Demo plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  onLoad(context) {
    events.push('load:' + context.name);
    context.tools.register({
      name: 'demo.echo',
      description: 'Echo input',
      execute(input) {
        return 'echo:' + String(input);
      }
    });
  },
  onEnable() {
    events.push('enable');
  },
  onDisable() {
    events.push('disable');
  },
  onUnload() {
    events.push('unload');
  }
};
`
    );

    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    const reloadResult: IPluginReloadResult = await loader.reload();

    expect(reloadResult).toEqual({
      total: 1,
      loaded: 1,
      disabled: 0,
      failed: 0,
      errors: []
    });
    expect(loader.list()).toMatchObject([
      {
        name: 'demo',
        version: [1, 2, 3],
        description: 'Demo plugin',
        status: EPluginStatus.ENABLED
      }
    ]);
    expect(loader.getToolService().list()).toEqual([
      {
        name: 'demo.echo',
        description: 'Echo input',
        plugin: 'demo'
      }
    ]);
    await expect(loader.executeTool('demo.echo', 'hi')).resolves.toBe(
      'echo:hi'
    );
    expect(events).toEqual(['load:demo', 'enable']);

    const disabledRecord: IPluginRecord = await loader.disable('DEMO');
    expect(disabledRecord.status).toBe(EPluginStatus.DISABLED);
    expect(loader.getToolService().list()).toEqual([]);
    expect(events).toEqual(['load:demo', 'enable', 'disable', 'unload']);
    expect(JSON.parse(readFileSync(stateFilePath, 'utf8'))).toEqual({
      disabled: ['demo']
    });
    await expect(loader.executeTool('demo.echo', 'hi')).rejects.toThrow(
      'Unknown tool: demo.echo'
    );

    const disabledReload: IPluginReloadResult = await loader.reload();
    expect(disabledReload).toMatchObject({
      total: 1,
      loaded: 0,
      disabled: 1,
      failed: 0
    });
    expect(loader.list()[0]?.status).toBe(EPluginStatus.DISABLED);

    const enabledRecord: IPluginRecord = await loader.enable('demo');
    expect(enabledRecord.status).toBe(EPluginStatus.ENABLED);
    expect(JSON.parse(readFileSync(stateFilePath, 'utf8'))).toEqual({
      disabled: []
    });
    await expect(loader.executeTool('demo.echo', 'again')).resolves.toBe(
      'echo:again'
    );
    expect(events).toEqual([
      'load:demo',
      'enable',
      'disable',
      'unload',
      'load:demo',
      'enable'
    ]);
  });

  it('reloads changed modules and reports discovery or load failures', async (): Promise<void> => {
    const demoDirectory: string = join(pluginsDirectory, 'demo');
    writePlugin(
      demoDirectory,
      { name: 'demo', version: [1, 0, 0], description: 'Demo plugin' },
      `module.exports = {
  tools: [{ name: 'demo.first', execute() { return 1; } }]
};`
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    await loader.reload();
    expect(loader.getToolService().list()).toEqual([
      {
        name: 'demo.first',
        description: '',
        plugin: 'demo'
      }
    ]);

    writePlugin(
      demoDirectory,
      { name: 'demo', version: [1, 0, 0], description: 'Demo plugin' },
      `module.exports = {
  tools: [{ name: 'demo.second', execute() { return 2; } }]
};`
    );
    writePlugin(
      join(pluginsDirectory, 'broken'),
      { name: 'broken', version: [1, 0, 0], description: 'Broken plugin' },
      `module.exports = {
  onLoad() {
    throw new Error('broken plugin');
  }
};`
    );
    const result: IPluginReloadResult = await loader.reload();
    const tools: IPluginToolInfo[] = loader.getToolService().list();

    expect(result).toMatchObject({
      total: 2,
      loaded: 1,
      disabled: 0,
      failed: 1
    });
    expect(result.errors[0]).toContain('broken plugin');
    expect(tools).toEqual([
      {
        name: 'demo.second',
        description: '',
        plugin: 'demo'
      }
    ]);
    expect(
      loader
        .list()
        .some(
          (plugin: IPluginRecord): boolean =>
            plugin.name === 'broken' &&
            plugin.status === EPluginStatus.ERROR &&
            plugin.error === 'broken plugin'
        )
    ).toBe(true);
  });
});
