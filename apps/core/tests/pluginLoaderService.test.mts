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
      translate: (key: string): string => {
        if (key === '142') {
          return '[plugin] Hook "%s" for "%s" timed out after %s ms';
        }
        return key;
      }
    }
  }
}));

import { EPluginStatus } from '../src/enums/EPluginStatus';
import type { IPluginRecord } from '../src/interfaces/IPluginRecord';
import type { IPluginReloadResult } from '../src/interfaces/IPluginReloadResult';
import type { IPluginToolInfo } from '../src/interfaces/IPluginToolInfo';
import BlacklistService from '../src/service/blacklistService';
import PluginCommandService from '../src/service/pluginCommandService';
import { PLUGIN_HOOK_TIMEOUT_MS } from '../src/service/plugin/pluginHookTimeout';
import PluginLoaderService from '../src/service/pluginLoaderService';
import PluginRuntimeService from '../src/service/pluginRuntimeService';
import ToolService from '../src/service/toolService';
import { Command } from '../../plugin-sdk/src/command';

interface IDeferred {
  promise: Promise<void>;
  resolve: () => void;
}

function createDeferred(): IDeferred {
  let resolveGate: () => void = (): void => void 0;
  const promise: Promise<void> = new Promise<void>(
    (resolve: () => void): void => {
      resolveGate = resolve;
    }
  );
  return {
    promise,
    resolve: (): void => {
      resolveGate();
    }
  };
}

function flushMacrotask(): Promise<void> {
  return new Promise<void>(
    (resolve: (value: void | PromiseLike<void>) => void): void => {
      setImmediate(resolve);
    }
  );
}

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
  writeFileSync(join(pluginDirectory, 'index.ts'), source, 'utf8');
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
    (globalThis as unknown as Record<string, unknown>).__mcbbsmisPluginCommand =
      Command;
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
    delete (globalThis as unknown as Record<string, unknown>)
      .__mcbbsmisPluginEvents;
    delete (globalThis as unknown as Record<string, unknown>)
      .__mcbbsmisPluginCommand;
  });

  it('loads plugins, runs lifecycle hooks, and persists disabled state', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'demo'),
      {
        id: 'demo',
        name: 'demo',
        version: [1, 2, 3],
        description: 'Demo plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    constructor() {
      this.label = 'demo';
    }
    onLoad(context) {
      events.push('load:' + context.info.name + ':' + this.label);
      context.tools.register({
        name: 'demo.echo',
        description: 'Echo input',
        execute(input) {
          return 'echo:' + String(input);
        }
      });
    }
    onEnable() {
      events.push('enable:' + this.label);
    }
    onDisable() {
      events.push('disable:' + this.label);
    }
    onUnload() {
      events.push('unload:' + this.label);
    }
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
        id: 'demo',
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
    expect(events).toEqual(['load:demo:demo', 'enable:demo']);

    const disabledRecord: IPluginRecord = await loader.disable('DEMO');
    expect(disabledRecord.status).toBe(EPluginStatus.DISABLED);
    expect(loader.getToolService().list()).toEqual([]);
    expect(events).toEqual([
      'load:demo:demo',
      'enable:demo',
      'disable:demo',
      'unload:demo'
    ]);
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
      'load:demo:demo',
      'enable:demo',
      'disable:demo',
      'unload:demo',
      'load:demo:demo',
      'enable:demo'
    ]);
  });

  it('unloads all plugins without persisting a disabled state', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'shutdown-demo'),
      {
        id: 'shutdown-demo',
        name: 'shutdown-demo',
        version: [1, 0, 0],
        description: 'Shutdown demo'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    constructor() {
      this.tools = [
        { name: 'shutdown.echo', execute() { return 'ok'; } }
      ];
    }
    onDisable() {
      events.push('disable');
    }
    onUnload() {
      events.push('unload');
    }
  }
};
`
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    await loader.reload();
    expect(loader.getToolService().list()).toHaveLength(1);

    await loader.unloadAllPlugins();

    expect(events).toEqual(['disable', 'unload']);
    expect(loader.getToolService().list()).toEqual([]);
  });

  it('reloads changed modules and reports discovery or load failures', async (): Promise<void> => {
    const demoDirectory: string = join(pluginsDirectory, 'demo');
    writePlugin(
      demoDirectory,
      {
        id: 'demo',
        name: 'demo',
        version: [1, 0, 0],
        description: 'Demo plugin'
      },
      `module.exports = {
  Plugin: class Plugin {
    constructor() {
      this.tools = [{ name: 'demo.first', execute() { return 1; } }];
    }
  }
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
      {
        id: 'demo',
        name: 'demo',
        version: [1, 0, 0],
        description: 'Demo plugin'
      },
      `module.exports = {
  Plugin: class Plugin {
    constructor() {
      this.tools = [{ name: 'demo.second', execute() { return 2; } }];
    }
  }
};`
    );
    writePlugin(
      join(pluginsDirectory, 'broken'),
      {
        id: 'broken',
        name: 'broken',
        version: [1, 0, 0],
        description: 'Broken plugin'
      },
      `module.exports = {
  Plugin: class Plugin {
    onLoad() {
      throw new Error('broken plugin');
    }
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

  it('reports a missing plugin entry file as an error', async (): Promise<void> => {
    const pluginDirectory: string = join(pluginsDirectory, 'missing-entry');
    mkdirSync(pluginDirectory, { recursive: true });
    writeFileSync(
      join(pluginDirectory, 'manifest.json'),
      JSON.stringify({
        id: 'missing-entry',
        name: 'missing-entry',
        version: [1, 0, 0],
        description: 'Missing entry plugin',
        entry: 'index.mjs'
      }),
      'utf8'
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    const reloadResult: IPluginReloadResult = await loader.reload();

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 0,
      disabled: 0,
      failed: 1
    });
    const record: IPluginRecord | undefined = loader
      .list()
      .find(
        (plugin: IPluginRecord): boolean => plugin.name === 'missing-entry'
      );
    expect(record?.status).toBe(EPluginStatus.ERROR);
    expect(record?.error).toContain('missing-entry');
    expect(record?.error).toContain('entry');
    expect(record?.error).toContain('not found');
    expect(
      reloadResult.errors.some(
        (error: string): boolean =>
          error.includes('missing-entry') && error.includes('not found')
      )
    ).toBe(true);
    expect(loader.getToolService().list()).toEqual([]);
  });

  it('loads ESM plugins that export the Plugin class', async (): Promise<void> => {
    const pluginDirectory: string = join(pluginsDirectory, 'esm-demo');
    mkdirSync(pluginDirectory, { recursive: true });
    writeFileSync(
      join(pluginDirectory, 'manifest.json'),
      JSON.stringify({
        id: 'esm-demo',
        name: 'esm-demo',
        version: [1, 0, 0],
        description: 'ESM plugin',
        entry: 'index.mjs'
      }),
      'utf8'
    );
    writeFileSync(
      join(pluginDirectory, 'index.mjs'),
      `const events = globalThis.__mcbbsmisPluginEvents;
export class Plugin {
  constructor() {
    this.label = 'esm';
  }
  onLoad(context) {
    events.push('load:' + context.info.name + ':' + this.label);
    context.tools.register({
      name: 'esm.echo',
      execute(input) {
        return 'esm:' + String(input);
      }
    });
  }
}
`,
      'utf8'
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    const reloadResult: IPluginReloadResult = await loader.reload();

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      disabled: 0,
      failed: 0
    });
    await expect(loader.executeTool('esm.echo', 'hi')).resolves.toBe('esm:hi');
    expect(events).toEqual(['load:esm-demo:esm']);
  });

  it('loads TypeScript plugins that use enums', async (): Promise<void> => {
    const pluginDirectory: string = join(pluginsDirectory, 'ts-enum');
    mkdirSync(pluginDirectory, { recursive: true });
    writeFileSync(
      join(pluginDirectory, 'manifest.json'),
      JSON.stringify({
        id: 'ts-enum',
        name: 'ts-enum',
        version: [1, 0, 0],
        description: 'TypeScript enum plugin'
      }),
      'utf8'
    );
    writeFileSync(
      join(pluginDirectory, 'index.ts'),
      `enum EMode {
  ACTIVE = 'active'
}

const events = globalThis.__mcbbsmisPluginEvents;
export default class Plugin {
  onLoad(context) {
    events.push('load:' + EMode.ACTIVE);
    context.tools.register({
      name: 'enum.mode',
      execute() {
        return EMode.ACTIVE;
      }
    });
  }
}
`,
      'utf8'
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    const reloadResult: IPluginReloadResult = await loader.reload();

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      disabled: 0,
      failed: 0
    });
    await expect(loader.executeTool('enum.mode', 'x')).resolves.toBe('active');
    expect(events).toEqual(['load:active']);
  });

  it('exposes the chat capability on the plugin context', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'chat-demo'),
      {
        id: 'chat-demo',
        name: 'chat-demo',
        version: [1, 0, 0],
        description: 'Chat plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onLoad(context) {
      events.push(
        'chat:' + typeof context.message.chat + ':' + typeof context.message.chat.send
      );
    }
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

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      failed: 0
    });
    expect(events).toEqual(['chat:object:function']);
  });

  it('registers plugin commands, cleans them on disable, and cleans up after load failure', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'cmd-demo'),
      {
        id: 'cmd-demo',
        name: 'cmd-demo',
        version: [1, 0, 0],
        description: 'Command plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
const Command = globalThis.__mcbbsmisPluginCommand;
module.exports = {
  Plugin: class Plugin {
    onEnable(context) {
      events.push('enable:command');
      events.push('command-in-context:' + ('command' in context));
      events.push('command-enumerable:' + Object.keys(context).includes('command'));
      new Command('hello').register(context);
      new Command('custom').description('Custom').version([2, 3, 4]).register(context);
    }
  }
};
`
    );
    const commandService: PluginCommandService = new PluginCommandService();
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService(),
      new PluginRuntimeService(),
      new BlacklistService(join(tempRoot, 'blacklist.json')),
      commandService
    );

    const reloadResult: IPluginReloadResult = await loader.reload();
    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      failed: 0
    });
    expect(commandService.has('hello')).toBe(true);
    expect(commandService.list()).toEqual([
      {
        name: 'custom',
        description: 'Custom',
        version: [2, 3, 4],
        plugin: 'cmd-demo'
      },
      {
        name: 'hello',
        description: 'Command plugin',
        version: [1, 0, 0],
        plugin: 'cmd-demo'
      }
    ]);
    expect(events).toEqual([
      'enable:command',
      'command-in-context:false',
      'command-enumerable:false'
    ]);

    await loader.disable('cmd-demo');
    expect(commandService.has('hello')).toBe(false);
    expect(commandService.has('custom')).toBe(false);
    expect(commandService.list()).toEqual([]);

    writePlugin(
      join(pluginsDirectory, 'cmd-broken'),
      {
        id: 'cmd-broken',
        name: 'cmd-broken',
        version: [1, 0, 0],
        description: 'Broken'
      },
      `
const Command = globalThis.__mcbbsmisPluginCommand;
module.exports = {
  Plugin: class Plugin {
    onEnable(context) {
      new Command('ghost').description('Ghost').register(context);
      throw new Error('enable failed');
    }
  }
};
`
    );
    const failedReload: IPluginReloadResult = await loader.reload();
    expect(failedReload).toMatchObject({
      total: 2,
      loaded: 0,
      failed: 1
    });
    expect(failedReload.errors[0]).toContain('enable failed');
    expect(commandService.has('ghost')).toBe(false);
    expect(commandService.list()).toEqual([]);
  });

  it('rejects reserved command names without aborting the reload', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'reserved-cmd'),
      {
        id: 'reserved-cmd',
        name: 'reserved-cmd',
        version: [1, 0, 0],
        description: 'Reserved'
      },
      `
const Command = globalThis.__mcbbsmisPluginCommand;
module.exports = {
  Plugin: class Plugin {
    onEnable(context) {
      new Command('help').register(context);
    }
  }
};
`
    );
    writePlugin(
      join(pluginsDirectory, 'valid-cmd'),
      {
        id: 'valid-cmd',
        name: 'valid-cmd',
        version: [1, 0, 0],
        description: 'Valid'
      },
      `
const Command = globalThis.__mcbbsmisPluginCommand;
module.exports = {
  Plugin: class Plugin {
    onEnable(context) {
      new Command('validcmd').description('Valid').register(context);
    }
  }
};
`
    );
    const commandService: PluginCommandService = new PluginCommandService();
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService(),
      new PluginRuntimeService(),
      new BlacklistService(join(tempRoot, 'blacklist.json')),
      commandService
    );

    const reloadResult: IPluginReloadResult = await loader.reload();
    expect(reloadResult).toMatchObject({
      total: 2,
      loaded: 1,
      failed: 1
    });
    const reservedRecord: IPluginRecord | undefined = loader
      .list()
      .find((plugin: IPluginRecord): boolean => plugin.name === 'reserved-cmd');
    expect(reservedRecord?.status).toBe(EPluginStatus.ERROR);
    expect(reservedRecord?.error).toContain('reserved');
    expect(reservedRecord?.error).toContain('help');
    expect(
      reloadResult.errors.some(
        (error: string): boolean =>
          error.includes('reserved-cmd') &&
          error.includes('reserved') &&
          error.includes('help')
      )
    ).toBe(true);
    expect(commandService.has('help')).toBe(false);
    expect(commandService.list()).toEqual([
      {
        name: 'validcmd',
        description: 'Valid',
        version: [1, 0, 0],
        plugin: 'valid-cmd'
      }
    ]);
  });

  it('serializes concurrent disable and reload calls without interleaving', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'serial'),
      {
        id: 'serial',
        name: 'serial',
        version: [1, 0, 0],
        description: 'Serial plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onLoad() { events.push('load'); }
    onEnable() { events.push('enable'); }
    onDisable() {
      events.push('disable:start');
      return globalThis.__mcbbsmisPluginGate.then(() => {
        events.push('disable:end');
      });
    }
    onUnload() { events.push('unload'); }
  }
};
`
    );
    const gate: IDeferred = createDeferred();
    (globalThis as unknown as Record<string, unknown>).__mcbbsmisPluginGate =
      gate.promise;
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    await loader.reload();
    expect(events).toEqual(['load', 'enable']);

    const disablePromise: Promise<IPluginRecord> = loader.disable('serial');
    await flushMacrotask();
    const reloadPromise: Promise<IPluginReloadResult> = loader.reload();
    await flushMacrotask();
    expect(events).toEqual(['load', 'enable', 'disable:start']);

    gate.resolve();
    const disabledRecord: IPluginRecord = await disablePromise;
    const reloadResult: IPluginReloadResult = await reloadPromise;
    expect(disabledRecord.status).toBe(EPluginStatus.DISABLED);
    expect(events).toEqual([
      'load',
      'enable',
      'disable:start',
      'disable:end',
      'unload'
    ]);
    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 0,
      disabled: 1,
      failed: 0
    });
    expect(JSON.parse(readFileSync(stateFilePath, 'utf8'))).toEqual({
      disabled: ['serial']
    });
    expect(loader.list()[0]?.status).toBe(EPluginStatus.DISABLED);
  });

  it('times out a never-resolving onLoad hook and records an error', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'hanging-load'),
      {
        id: 'hanging-load',
        name: 'hanging-load',
        version: [1, 0, 0],
        description: 'Hanging load'
      },
      `
module.exports = {
  Plugin: class Plugin {
    onLoad() {
      return new Promise(() => {});
    }
  }
};
`
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const reloadPromise: Promise<IPluginReloadResult> = loader.reload();
      await vi.advanceTimersByTimeAsync(PLUGIN_HOOK_TIMEOUT_MS);
      const reloadResult: IPluginReloadResult = await reloadPromise;
      expect(reloadResult).toMatchObject({
        total: 1,
        loaded: 0,
        disabled: 0,
        failed: 1
      });
      expect(reloadResult.errors[0]).toContain('timed out');
      const record: IPluginRecord | undefined = loader.list()[0];
      expect(record?.status).toBe(EPluginStatus.ERROR);
      expect(record?.error).toContain('timed out');
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('times out a never-resolving onDisable hook and finishes unloading', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'hanging-disable'),
      {
        id: 'hanging-disable',
        name: 'hanging-disable',
        version: [1, 0, 0],
        description: 'Hanging disable'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onDisable() {
      events.push('disable:start');
      return new Promise(() => {});
    }
    onUnload() {
      events.push('unload');
    }
  }
};
`
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    await loader.reload();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const disablePromise: Promise<IPluginRecord> =
        loader.disable('hanging-disable');
      await vi.advanceTimersByTimeAsync(PLUGIN_HOOK_TIMEOUT_MS);
      const record: IPluginRecord = await disablePromise;
      expect(record.status).toBe(EPluginStatus.DISABLED);
      expect(events).toEqual(['disable:start', 'unload']);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reloads changed ESM submodules on reload', async (): Promise<void> => {
    const pluginDirectory: string = join(pluginsDirectory, 'esm-sub');
    mkdirSync(pluginDirectory, { recursive: true });
    writeFileSync(
      join(pluginDirectory, 'manifest.json'),
      JSON.stringify({
        id: 'esm-sub',
        name: 'esm-sub',
        version: [1, 0, 0],
        description: 'ESM submodule plugin',
        entry: 'index.mjs'
      }),
      'utf8'
    );
    writeFileSync(
      join(pluginDirectory, 'helper.mjs'),
      'export const LABEL = "v1";\n',
      'utf8'
    );
    writeFileSync(
      join(pluginDirectory, 'index.mjs'),
      `import { LABEL } from './helper.mjs';
export class Plugin {
  constructor() {
    this.tools = [
      {
        name: 'esm.label',
        execute() {
          return LABEL;
        }
      }
    ];
  }
}
`,
      'utf8'
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );
    await loader.reload();
    await expect(loader.executeTool('esm.label', null)).resolves.toBe('v1');
    writeFileSync(
      join(pluginDirectory, 'helper.mjs'),
      'export const LABEL = "v2";\n',
      'utf8'
    );
    await loader.reload();
    await expect(loader.executeTool('esm.label', null)).resolves.toBe('v2');
  });

  it('exposes no public config API and binds a hidden config store', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'config-demo'),
      {
        id: 'config-demo',
        name: 'config-demo',
        version: [1, 0, 0],
        description: 'Config plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onLoad(context) {
      const configKey = Symbol.for('mcbbsmis.pluginConfigStore');
      const descriptor = Object.getOwnPropertyDescriptor(context, configKey);
      events.push('config-in-context:' + ('config' in context));
      events.push('config-enumerable:' + Object.keys(context).includes('config'));
      events.push('config-symbol-enumerable:' + Boolean(descriptor?.enumerable));
      const store = descriptor.value.createStore();
      store.set('greeting', 'hello');
      events.push('config-greeting:' + store.get('greeting'));
    }
  }
};
`
    );
    const configsDirectory: string = join(tempRoot, 'config', 'plugins');
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService(),
      new PluginRuntimeService(),
      new BlacklistService(join(tempRoot, 'blacklist.json')),
      new PluginCommandService(),
      configsDirectory
    );

    const reloadResult: IPluginReloadResult = await loader.reload();

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      failed: 0
    });
    expect(events).toEqual([
      'config-in-context:false',
      'config-enumerable:false',
      'config-symbol-enumerable:false',
      'config-greeting:hello'
    ]);
    expect(
      JSON.parse(
        readFileSync(join(configsDirectory, 'config-demo.json'), 'utf8')
      )
    ).toEqual({ greeting: 'hello' });
  });

  it('exposes grouped plugin metadata and capabilities on the context', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'meta-demo'),
      {
        id: 'meta-plugin-id',
        name: 'Meta Demo',
        version: [2, 3, 1],
        description: 'Meta plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onLoad(context) {
      events.push('info-id:' + context.info.id);
      events.push('info-name:' + context.info.name);
      events.push('info-version:' + context.info.version.join('.'));
      events.push('info-description:' + context.info.description);
      events.push('path-root:' + context.path.root.endsWith('meta-demo'));
      events.push('system-logger:' + typeof context.system.logger.info);
      events.push('system-config:' + typeof context.system.config.get);
      events.push('message-danmaku:' + typeof context.message.danmaku.send);
      events.push('message-chat:' + typeof context.message.chat.send);
      context.tools.register({
        name: 'meta.echo',
        execute() {
          return 'meta';
        }
      });
    }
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

    expect(reloadResult).toMatchObject({
      total: 1,
      loaded: 1,
      failed: 0
    });
    expect(events).toEqual([
      'info-id:meta-plugin-id',
      'info-name:Meta Demo',
      'info-version:2.3.1',
      'info-description:Meta plugin',
      'path-root:true',
      'system-logger:function',
      'system-config:function',
      'message-danmaku:function',
      'message-chat:function'
    ]);
    expect(loader.getToolService().list()).toEqual([
      {
        name: 'meta.echo',
        description: '',
        plugin: 'Meta Demo'
      }
    ]);
    expect(loader.list()[0]?.id).toBe('meta-plugin-id');
  });

  it('uses the plugin name as host identity while the id only identifies duplicates', async (): Promise<void> => {
    writePlugin(
      join(pluginsDirectory, 'alpha'),
      {
        id: 'alpha-id',
        name: 'Alpha Display',
        version: [1, 0, 0],
        description: 'Alpha plugin'
      },
      `
const events = globalThis.__mcbbsmisPluginEvents;
module.exports = {
  Plugin: class Plugin {
    onLoad(context) {
      events.push('load:' + context.info.id + ':' + context.info.name);
    }
  }
};
`
    );
    const loader: PluginLoaderService = new PluginLoaderService(
      pluginsDirectory,
      stateFilePath,
      new ToolService()
    );

    await loader.reload();

    expect(events).toEqual(['load:alpha-id:Alpha Display']);
    expect(loader.has('alpha display')).toBe(true);
    expect(loader.has('ALPHA DISPLAY')).toBe(true);
    expect(loader.has('alpha-id')).toBe(false);
    expect(loader.has('missing')).toBe(false);
    expect(loader.list()[0]?.id).toBe('alpha-id');
    expect(loader.list()[0]?.name).toBe('Alpha Display');

    const disabledRecord: IPluginRecord = await loader.disable('alpha display');
    expect(disabledRecord.name).toBe('Alpha Display');
    expect(disabledRecord.status).toBe(EPluginStatus.DISABLED);
    expect(JSON.parse(readFileSync(stateFilePath, 'utf8'))).toEqual({
      disabled: ['Alpha Display']
    });

    const enabledRecord: IPluginRecord = await loader.enable('ALPHA DISPLAY');
    expect(enabledRecord.status).toBe(EPluginStatus.ENABLED);
    expect(JSON.parse(readFileSync(stateFilePath, 'utf8'))).toEqual({
      disabled: []
    });

    await expect(loader.disable('missing')).rejects.toThrow(
      'Plugin not found: missing'
    );
  });
});