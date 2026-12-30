import Config from '../config';
import { EPluginStatus } from '../enums/EPluginStatus';
import type { ILoadedPlugin } from '../interfaces/ILoadedPlugin';
import type { IPluginDescriptor } from '../interfaces/IPluginDescriptor';
import type { IPluginDiscoveryResult } from '../interfaces/IPluginDiscoveryResult';
import type { IPluginLogger } from '../interfaces/IPluginLogger';
import type { IPluginModule } from '../interfaces/IPluginModule';
import type { IPluginRecord } from '../interfaces/IPluginRecord';
import type { IPluginReloadResult } from '../interfaces/IPluginReloadResult';
import type { IPluginContext } from '../interfaces/IPluginContext';
import type { IPluginState } from '../interfaces/IPluginState';
import type { TPluginHook } from '../types/TPluginHook';
import { formatMessage } from '../utils/formatMessage';
import { LOGGER } from '../utils/logger';
import BlacklistService from './blacklistService';
import { createPluginConfigsApi } from './plugin/pluginConfigs';
import { createPluginConfigStoreFactory } from './plugin/pluginConfigStore';
import { discoverPlugins } from './plugin/pluginDiscovery';
import { getErrorMessage } from './plugin/pluginError';
import { invokeHookWithTimeout } from './plugin/pluginHookTimeout';
import { loadPluginModule } from './plugin/pluginModuleLoader';
import { loadPluginState, savePluginState } from './plugin/pluginStateStore';
import PluginCommandService from './pluginCommandService';
import PluginRuntimeService from './pluginRuntimeService';
import ToolService from './toolService';

const PLUGIN_COMMAND_REGISTRY_KEY: symbol = Symbol.for(
  'mcbbsmis.pluginCommandRegistry'
);
const PLUGIN_CONFIG_STORE_KEY: symbol = Symbol.for(
  'mcbbsmis.pluginConfigStore'
);

function createPluginLogger(pluginName: string): IPluginLogger {
  const prefix: string = `[plugin:${pluginName}]`;
  return {
    debug: (message: string): void => {
      LOGGER.debug(
        formatMessage(Config.LANGUAGE.translate('118'), [prefix, message])
      );
    },
    info: (message: string): void => {
      LOGGER.info(
        formatMessage(Config.LANGUAGE.translate('118'), [prefix, message])
      );
    },
    warn: (message: string): void => {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('118'), [prefix, message])
      );
    },
    error: (message: string): void => {
      LOGGER.error(
        formatMessage(Config.LANGUAGE.translate('118'), [prefix, message])
      );
    }
  };
}

function statusToMessage(error: unknown): string {
  return getErrorMessage(error);
}

function releaseLifecycle(release: (() => void) | undefined): void {
  if (release !== void 0) {
    release();
  }
}

class PluginLoaderService {
  private static INSTANCE: PluginLoaderService | undefined;

  private readonly pluginsDirPath: string;
  private readonly stateFilePath: string;
  private readonly toolService: ToolService;
  private readonly runtimeService: PluginRuntimeService;
  private readonly blacklistService: BlacklistService;
  private readonly commandService: PluginCommandService;
  private readonly pluginConfigsDirPath: string;
  private readonly records: Map<string, IPluginRecord> = new Map();
  private readonly loadedPlugins: Map<string, ILoadedPlugin> = new Map();
  private state: IPluginState = { disabled: [] };
  private lifecycleChain: Promise<void> = Promise.resolve();
  public constructor(
    pluginsDirPath: string = Config.PLUGINS_DIR_PATH,
    stateFilePath: string = Config.PLUGINS_STATE_FILE_PATH,
    toolService: ToolService = new ToolService(),
    runtimeService: PluginRuntimeService = PluginRuntimeService.getInstance(),
    blacklistService: BlacklistService = BlacklistService.getInstance(),
    commandService: PluginCommandService = PluginCommandService.getInstance(),
    pluginConfigsDirPath: string = Config.PLUGIN_CONFIGS_DIR_PATH
  ) {
    this.pluginsDirPath = pluginsDirPath;
    this.stateFilePath = stateFilePath;
    this.toolService = toolService;
    this.runtimeService = runtimeService;
    this.blacklistService = blacklistService;
    this.commandService = commandService;
    this.pluginConfigsDirPath = pluginConfigsDirPath;
  }

  public static getInstance(): PluginLoaderService {
    const existing: PluginLoaderService | undefined =
      PluginLoaderService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: PluginLoaderService = new PluginLoaderService();
    PluginLoaderService.INSTANCE = created;
    return created;
  }

  private async runLifecycle<T>(operation: () => Promise<T>): Promise<T> {
    let release: (() => void) | undefined;
    const previous: Promise<void> = this.lifecycleChain;
    this.lifecycleChain = new Promise<void>((resolve: () => void): void => {
      release = resolve;
    });
    await previous;
    try {
      return await operation();
    } finally {
      releaseLifecycle(release);
    }
  }

  public async reload(): Promise<IPluginReloadResult> {
    return await this.runLifecycle((): Promise<IPluginReloadResult> =>
      this.reloadInternal()
    );
  }

  public async unloadAllPlugins(): Promise<void> {
    return await this.runLifecycle((): Promise<void> => this.unloadAll());
  }

  private async reloadInternal(): Promise<IPluginReloadResult> {
    await this.unloadAll();
    this.records.clear();
    this.state = loadPluginState(this.stateFilePath);

    const discovery: IPluginDiscoveryResult = discoverPlugins(
      this.pluginsDirPath
    );
    const errors: string[] = [];
    for (const errorInfo of discovery.errors) {
      const message: string = `${errorInfo.path}: ${errorInfo.message}`;
      errors.push(message);
      LOGGER.warn(formatMessage(Config.LANGUAGE.translate('165'), [message]));
    }

    let loaded: number = 0;
    let disabled: number = 0;
    let failed: number = discovery.errors.length;

    for (const descriptor of discovery.plugins) {
      const record: IPluginRecord = {
        ...descriptor,
        status: EPluginStatus.DISABLED,
        error: null
      };
      this.records.set(descriptor.name, record);

      if (this.isDisabled(descriptor.name)) {
        disabled += 1;
        continue;
      }

      try {
        await this.loadPlugin(descriptor);
        record.status = EPluginStatus.ENABLED;
        record.error = null;
        loaded += 1;
      } catch (error: unknown) {
        const errorMessage: string = statusToMessage(error);
        record.status = EPluginStatus.ERROR;
        record.error = errorMessage;
        failed += 1;
        const message: string = `${descriptor.name}: ${errorMessage}`;
        errors.push(message);
        LOGGER.error(
          formatMessage(Config.LANGUAGE.translate('130'), [message])
        );
      }
    }

    const loadedPluginLabels: string[] = Array.from(this.loadedPlugins.values())
      .sort((left: ILoadedPlugin, right: ILoadedPlugin): number =>
        left.descriptor.name.localeCompare(right.descriptor.name)
      )
      .map(
        (loaded: ILoadedPlugin): string =>
          `${loaded.descriptor.name}@${loaded.descriptor.version.join('.')}`
      );
    if (loadedPluginLabels.length > 0) {
      LOGGER.info(
        formatMessage(Config.LANGUAGE.translate('128'), [
          loadedPluginLabels.length,
          loadedPluginLabels.join(', ')
        ])
      );
    } else {
      LOGGER.info(Config.LANGUAGE.translate('129'));
    }

    return {
      total: discovery.plugins.length + discovery.errors.length,
      loaded,
      disabled,
      failed,
      errors
    };
  }

  public list(): IPluginRecord[] {
    return Array.from(this.records.values())
      .sort((left: IPluginRecord, right: IPluginRecord): number =>
        left.name.localeCompare(right.name)
      )
      .map((record: IPluginRecord): IPluginRecord => ({ ...record }));
  }

  public has(name: string): boolean {
    return this.findRecord(name) !== void 0;
  }

  public async disable(name: string): Promise<IPluginRecord> {
    return await this.runLifecycle(async (): Promise<IPluginRecord> => {
      const record: IPluginRecord | undefined = this.findRecord(name);
      if (!record) {
        throw new Error(`Plugin not found: ${name}`);
      }

      if (!this.isDisabled(record.name)) {
        const previousDisabled: string[] = [...this.state.disabled];
        this.state.disabled.push(record.name);
        try {
          savePluginState(this.stateFilePath, this.state);
        } catch (error: unknown) {
          this.state.disabled = previousDisabled;
          throw error;
        }
      }

      await this.unloadPlugin(record.name);
      record.status = EPluginStatus.DISABLED;
      record.error = null;
      return { ...record };
    });
  }

  public async enable(name: string): Promise<IPluginRecord> {
    return await this.runLifecycle(async (): Promise<IPluginRecord> => {
      const record: IPluginRecord | undefined = this.findRecord(name);
      if (!record) {
        throw new Error(`Plugin not found: ${name}`);
      }

      if (
        record.status === EPluginStatus.ENABLED &&
        !this.isDisabled(record.name) &&
        this.loadedPlugins.has(record.name)
      ) {
        return { ...record };
      }

      if (this.isDisabled(record.name)) {
        const previousDisabled: string[] = [...this.state.disabled];
        this.state.disabled = this.state.disabled.filter(
          (disabledName: string): boolean =>
            disabledName.toLowerCase() !== record.name.toLowerCase()
        );
        try {
          savePluginState(this.stateFilePath, this.state);
        } catch (error: unknown) {
          this.state.disabled = previousDisabled;
          throw error;
        }
      }

      try {
        await this.loadPlugin(record);
        record.status = EPluginStatus.ENABLED;
        record.error = null;
      } catch (error: unknown) {
        record.status = EPluginStatus.ERROR;
        record.error = statusToMessage(error);
        throw error;
      }
      return { ...record };
    });
  }

  public getToolService(): ToolService {
    return this.toolService;
  }

  public getCommandService(): PluginCommandService {
    return this.commandService;
  }

  public executeTool(name: string, input: unknown): Promise<unknown> {
    return this.toolService.execute(name, input);
  }

  private findRecord(name: string): IPluginRecord | undefined {
    const normalizedName: string = name.trim().toLowerCase();
    if (normalizedName.length === 0) {
      return void 0;
    }
    for (const record of this.records.values()) {
      if (record.name.toLowerCase() === normalizedName) {
        return record;
      }
    }
    return void 0;
  }

  private isDisabled(name: string): boolean {
    return this.state.disabled.some(
      (disabledName: string): boolean =>
        disabledName.toLowerCase() === name.toLowerCase()
    );
  }

  private async unloadAll(): Promise<void> {
    const loadedNames: string[] = Array.from(this.loadedPlugins.keys());
    for (const name of loadedNames) {
      await this.unloadPlugin(name);
    }
  }

  private async unloadPlugin(pluginName: string): Promise<void> {
    const loaded: ILoadedPlugin | undefined =
      this.loadedPlugins.get(pluginName);
    if (!loaded) {
      this.toolService.unregisterOwner(pluginName);
      this.runtimeService.unregisterOwner(pluginName);
      this.commandService.unregisterOwner(pluginName);
      return;
    }

    this.loadedPlugins.delete(pluginName);
    await this.invokeLifecycleHook('onDisable', loaded, pluginName);
    await this.invokeLifecycleHook('onUnload', loaded, pluginName);
    this.toolService.unregisterOwner(pluginName);
    this.runtimeService.unregisterOwner(pluginName);
    this.commandService.unregisterOwner(pluginName);
  }

  private async invokeLifecycleHook(
    hookName: 'onDisable' | 'onUnload',
    loaded: ILoadedPlugin,
    pluginName: string
  ): Promise<void> {
    const hook: TPluginHook | undefined = loaded.module[hookName];
    if (!hook) {
      return;
    }
    try {
      await invokeHookWithTimeout(hook, loaded.context, pluginName, hookName);
    } catch (error: unknown) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('131'), [
          hookName,
          pluginName,
          getErrorMessage(error)
        ])
      );
    }
  }

  private async loadPlugin(descriptor: IPluginDescriptor): Promise<void> {
    if (this.loadedPlugins.has(descriptor.name)) {
      await this.unloadPlugin(descriptor.name);
    }

    const pluginModule: IPluginModule = await loadPluginModule(descriptor);
    const context: IPluginContext = {
      info: {
        id: descriptor.id,
        name: descriptor.name,
        version: descriptor.version,
        description: descriptor.description
      },
      path: {
        root: descriptor.rootPath
      },
      system: {
        logger: createPluginLogger(descriptor.name),
        config: createPluginConfigsApi(this.blacklistService)
      },
      tools: this.toolService.createScopedRegistry(descriptor.name),
      intercept: this.runtimeService.createInterceptorRegistry(descriptor.name),
      message: {
        danmaku: this.runtimeService.createDanmakuApi(descriptor.name),
        chat: this.runtimeService.createChatApi(descriptor.name)
      }
    };
    Object.defineProperty(context, PLUGIN_COMMAND_REGISTRY_KEY, {
      value: this.commandService.createScopedRegistry(descriptor.name, {
        description: descriptor.description,
        version: descriptor.version
      }),
      enumerable: false
    });
    Object.defineProperty(context, PLUGIN_CONFIG_STORE_KEY, {
      value: createPluginConfigStoreFactory(
        descriptor.name,
        this.pluginConfigsDirPath
      ),
      enumerable: false
    });

    try {
      if (pluginModule.onLoad) {
        await invokeHookWithTimeout(
          pluginModule.onLoad,
          context,
          descriptor.name,
          'onLoad'
        );
      }
      if (pluginModule.tools) {
        for (const tool of pluginModule.tools) {
          context.tools.register(tool);
        }
      }
      if (pluginModule.onEnable) {
        await invokeHookWithTimeout(
          pluginModule.onEnable,
          context,
          descriptor.name,
          'onEnable'
        );
      }
    } catch (error: unknown) {
      this.toolService.unregisterOwner(descriptor.name);
      this.runtimeService.unregisterOwner(descriptor.name);
      this.commandService.unregisterOwner(descriptor.name);
      if (pluginModule.onUnload) {
        try {
          await invokeHookWithTimeout(
            pluginModule.onUnload,
            context,
            descriptor.name,
            'onUnload'
          );
        } catch (cleanupError: unknown) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('132'), [
              descriptor.name,
              getErrorMessage(cleanupError)
            ])
          );
        }
      }
      throw error;
    }

    this.loadedPlugins.set(descriptor.name, {
      descriptor,
      module: pluginModule,
      context
    });
  }
}

export default PluginLoaderService;
