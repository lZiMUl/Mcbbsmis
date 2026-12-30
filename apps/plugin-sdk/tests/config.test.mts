import { describe, expect, it } from 'vitest';

import { Config } from '../src/index';
import type { IPluginConfigStore } from '../src/interfaces/IPluginConfigStore';
import type { IPluginConfigStoreFactory } from '../src/interfaces/IPluginConfigStoreFactory';
import type { IPluginContext } from '../src/interfaces/IPluginContext';

const CONFIG_STORE_KEY: symbol = Symbol.for('mcbbsmis.pluginConfigStore');

class FakeConfigStore implements IPluginConfigStore {
  public readonly values: Record<string, unknown> = {};

  public get(key: string): unknown {
    return Object.prototype.hasOwnProperty.call(this.values, key)
      ? this.values[key]
      : void 0;
  }

  public set(key: string, value: unknown): void {
    this.values[key] = value;
  }

  public has(key: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.values, key);
  }

  public delete(key: string): boolean {
    if (!this.has(key)) {
      return false;
    }
    delete this.values[key];
    return true;
  }

  public all(): Record<string, unknown> {
    return { ...this.values };
  }
}

interface IFakeContextResult {
  context: IPluginContext;
  calls: Array<{ name: string | undefined; format: string | undefined }>;
  store: FakeConfigStore;
}

function createContext(
  pluginId: string,
  pluginName: string = pluginId
): IFakeContextResult {
  const store: FakeConfigStore = new FakeConfigStore();
  const calls: Array<{ name: string | undefined; format: string | undefined }> =
    [];
  const factory: IPluginConfigStoreFactory = {
    createStore(name?: string, format?: string): IPluginConfigStore {
      calls.push({ name, format });
      return store;
    }
  };
  const context: IPluginContext = {
    info: {
      id: pluginId,
      name: pluginName,
      version: [1, 0, 0],
      description: ''
    },
    path: {
      root: ''
    },
    system: {
      logger: {
        debug: (): void => {},
        info: (): void => {},
        warn: (): void => {},
        error: (): void => {}
      },
      config: {}
    },
    tools: {
      register: (): never => {
        throw new Error('not used');
      },
      unregister: (): boolean => false,
      has: (): boolean => false,
      list: (): never[] => []
    },
    intercept: {
      listen: (): never => {
        throw new Error('not used');
      },
      unregister: (): boolean => false,
      has: (): boolean => false
    },
    message: {
      danmaku: {
        send: (): Promise<never> => Promise.reject(new Error('not used'))
      },
      chat: {
        send: (): Promise<boolean> => Promise.resolve(false)
      }
    }
  };
  Object.defineProperty(context, CONFIG_STORE_KEY, {
    value: factory,
    enumerable: false
  });
  return { context, calls, store };
}

describe('Config', (): void => {
  it('uses the plugin name by default and reads, writes, and deletes keys', (): void => {
    const { context, calls, store } = createContext('demo-plugin');
    const config: Config = new Config();

    config.register(context);

    expect(calls).toEqual([{ name: 'demo-plugin', format: 'json' }]);
    expect(config.get<string>('missing')).toBeUndefined();
    expect(config.get('missing', 'fallback')).toBe('fallback');
    expect(config.has('theme')).toBe(false);

    config.set('theme', 'dark');
    expect(store.values).toEqual({ theme: 'dark' });
    expect(config.has('theme')).toBe(true);
    expect(config.get('theme', 'fallback')).toBe('dark');
    expect(config.all()).toEqual({ theme: 'dark' });

    const snapshot: Record<string, unknown> = config.all();
    snapshot.theme = 'changed';
    expect(config.get('theme')).toBe('dark');

    expect(config.delete('theme')).toBe(true);
    expect(config.delete('theme')).toBe(false);
    expect(config.has('theme')).toBe(false);
  });

  it('uses the plugin name rather than the id as the default file name', (): void => {
    const { context, calls } = createContext('demo-id', 'Demo Display Name');
    const config: Config = new Config();

    config.register(context);

    expect(calls).toEqual([{ name: 'Demo Display Name', format: 'json' }]);
  });

  it('uses an explicit config name and accepts explicit json format', (): void => {
    const custom = createContext('demo-plugin');
    const customConfig: Config = new Config('custom', { format: 'json' });
    customConfig.register(custom.context);
    expect(custom.calls).toEqual([{ name: 'custom', format: 'json' }]);

    const withExtension = createContext('demo-plugin');
    const extensionConfig: Config = new Config('custom.json');
    extensionConfig.register(withExtension.context);
    expect(withExtension.calls).toEqual([
      { name: 'custom.json', format: 'json' }
    ]);
  });

  it('rejects unsupported formats and invalid config names', (): void => {
    expect(() => new Config('custom', { format: 'yaml' })).toThrow(
      'Unsupported plugin config format "yaml". Only "json" is supported.'
    );
    expect(() => new Config('   ')).toThrow(
      'Plugin config name must be a non-empty string.'
    );
  });

  it('keeps the config factory hidden from the public context', (): void => {
    const { context } = createContext('demo-plugin');
    expect('config' in context).toBe(false);
    expect(Object.keys(context)).not.toContain('config');
    expect(
      Object.getOwnPropertyDescriptor(context, CONFIG_STORE_KEY)?.enumerable
    ).toBe(false);
  });

  it('rejects contexts without a config store and calls before register', (): void => {
    const { context } = createContext('demo-plugin');
    const brokenContext: IPluginContext = { ...context };
    const brokenConfig: Config = new Config();
    expect(() => brokenConfig.register(brokenContext)).toThrow(
      'Config requires a plugin context with a config store.'
    );

    const unregistered: Config = new Config();
    expect(() => unregistered.get('key')).toThrow(
      'Config must be registered with a plugin context before use.'
    );
    expect(() => unregistered.set('key', 'value')).toThrow(
      'Config must be registered with a plugin context before use.'
    );
    expect(() => unregistered.has('key')).toThrow(
      'Config must be registered with a plugin context before use.'
    );
    expect(() => unregistered.delete('key')).toThrow(
      'Config must be registered with a plugin context before use.'
    );
    expect(() => unregistered.all()).toThrow(
      'Config must be registered with a plugin context before use.'
    );
  });
});
