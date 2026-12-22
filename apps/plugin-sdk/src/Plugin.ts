import type { IPluginTool } from './interfaces/IPluginTool';
import type { TPluginHook } from './types/TPluginHook';

/**
 * Base class for Mcbbsmis plugins.
 *
 * Plugins extend this class and implement the lifecycle hooks they need.
 * The host instantiates the exported class and invokes the hooks with an
 * {@link IPluginContext}.
 */
export class Plugin {
  declare public tools?: IPluginTool[];
  declare public onLoad?: TPluginHook;
  declare public onEnable?: TPluginHook;
  declare public onDisable?: TPluginHook;
  declare public onUnload?: TPluginHook;
}
