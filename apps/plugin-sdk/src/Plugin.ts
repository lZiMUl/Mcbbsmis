import type { IPlugin } from './interfaces/IPlugin';
import type { IPluginTool } from './interfaces/IPluginTool';

/**
 * Base class for Mcbbsmis plugins.
 *
 * Extend this class and override the lifecycle hooks you need. The host
 * instantiates the exported class and invokes the hooks with an
 * {@link IPluginContext}.
 */
export class Plugin implements IPlugin {
  public tools?: IPluginTool[];
}
