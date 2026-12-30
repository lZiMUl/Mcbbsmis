import type { IPluginConfigOptions } from './interfaces/IPluginConfigOptions';
import type { IPluginConfigStore } from './interfaces/IPluginConfigStore';
import type { IPluginConfigStoreFactory } from './interfaces/IPluginConfigStoreFactory';
import type { IPluginContext } from './interfaces/IPluginContext';
import type { TPluginConfigFormat } from './types/TPluginConfigFormat';

const CONFIG_STORE_KEY: symbol = Symbol.for('mcbbsmis.pluginConfigStore');

/**
 * Persistent key-value configuration stored by a plugin.
 *
 * A config instance only becomes usable after {@link register} binds it to a
 * plugin context. When no explicit name is passed to the constructor, the
 * plugin name from the registered context is used as the config file name.
 */
export class Config {
  private readonly init: string | undefined;
  private readonly format: TPluginConfigFormat;
  private store: IPluginConfigStore | undefined;

  public constructor(init?: string, config?: IPluginConfigOptions) {
    if (init !== void 0) {
      if (typeof init !== 'string' || init.trim().length === 0) {
        throw new Error('Plugin config name must be a non-empty string.');
      }
    }
    const formatValue: string = config?.format ?? 'json';
    if (formatValue !== 'json') {
      throw new Error(
        `Unsupported plugin config format "${formatValue}". Only "json" is supported.`
      );
    }
    this.init = init?.trim();
    this.format = formatValue as TPluginConfigFormat;
  }

  private static getFactory(
    context: IPluginContext
  ): IPluginConfigStoreFactory {
    const factory: IPluginConfigStoreFactory | undefined = (
      context as unknown as Record<
        symbol,
        IPluginConfigStoreFactory | undefined
      >
    )[CONFIG_STORE_KEY];
    if (factory === void 0) {
      throw new Error('Config requires a plugin context with a config store.');
    }
    return factory;
  }

  private requireStore(): IPluginConfigStore {
    if (this.store === void 0) {
      throw new Error(
        'Config must be registered with a plugin context before use.'
      );
    }
    return this.store;
  }

  public register(context: IPluginContext): void {
    const factory: IPluginConfigStoreFactory = Config.getFactory(context);
    const name: string = this.init ?? context.info.name;
    this.store = factory.createStore(name, this.format);
  }

  public get<T>(key: string): T | undefined;
  public get<T>(key: string, defaultValue: T): T;
  public get<T>(key: string, defaultValue?: T): T | undefined {
    const store: IPluginConfigStore = this.requireStore();
    const value: unknown = store.get(key);
    if (value === void 0) {
      return defaultValue;
    }
    return value as T;
  }

  public set<T>(key: string, value: T): void {
    this.requireStore().set(key, value);
  }

  public has(key: string): boolean {
    return this.requireStore().has(key);
  }

  public delete(key: string): boolean {
    return this.requireStore().delete(key);
  }

  public all(): Record<string, unknown> {
    return this.requireStore().all();
  }
}
