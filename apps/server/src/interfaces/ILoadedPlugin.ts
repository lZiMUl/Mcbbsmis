import type { IPluginDescriptor } from './IPluginDescriptor';
import type { IPluginModule } from './IPluginModule';
import type { IPluginRuntimeContext } from './IPluginRuntimeContext';

export interface ILoadedPlugin {
  descriptor: IPluginDescriptor;
  module: IPluginModule;
  context: IPluginRuntimeContext;
}
