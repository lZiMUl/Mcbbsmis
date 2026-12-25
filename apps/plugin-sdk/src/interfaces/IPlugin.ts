import type { IPluginTool } from './IPluginTool';
import type { IPluginContext } from './IPluginContext';

/**
 * Contract for Mcbbsmis plugins.
 *
 * Plugins extend {@link Plugin} (or implement this interface directly) and
 * implement the lifecycle hooks they need. The host instantiates the exported
 * class and invokes the hooks with an {@link IPluginContext}.
 */
export interface IPlugin {
  tools?: IPluginTool[];
  onLoad?(context: IPluginContext): void | Promise<void>;
  onEnable?(context: IPluginContext): void | Promise<void>;
  onDisable?(context: IPluginContext): void | Promise<void>;
  onUnload?(context: IPluginContext): void | Promise<void>;
}
