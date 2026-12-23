import type { IPluginTool } from './interfaces/IPluginTool';
import type { IPluginContext } from './interfaces/IPluginContext';

/**
 * Contract for Mcbbsmis plugins.
 *
 * Plugins implement this interface and implement the lifecycle hooks they need.
 * The host instantiates the exported class and invokes the hooks with an
 * {@link IPluginContext}.
 */
export interface Plugin {
  tools?: IPluginTool[];
  onLoad?(context: IPluginContext): void | Promise<void>;
  onEnable?(context: IPluginContext): void | Promise<void>;
  onDisable?(context: IPluginContext): void | Promise<void>;
  onUnload?(context: IPluginContext): void | Promise<void>;
}
