import type { IPluginCommandRegistry } from './IPluginCommandRegistry';
import type { IPluginRuntimeContext } from './IPluginRuntimeContext';

export interface IPluginContext extends IPluginRuntimeContext {
  command: IPluginCommandRegistry;
}
