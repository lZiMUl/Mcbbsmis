import type { IPluginCommandRegistry } from './IPluginCommandRegistry';
import type { IPluginContext } from './IPluginContext';

export interface IPluginRuntimeContext extends IPluginContext {
  command: IPluginCommandRegistry;
}
