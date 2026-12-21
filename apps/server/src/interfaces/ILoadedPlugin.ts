import type { IPluginContext } from './IPluginContext';
import type { IPluginDescriptor } from './IPluginDescriptor';
import type { IPluginModule } from './IPluginModule';

export interface ILoadedPlugin {
  descriptor: IPluginDescriptor;
  module: IPluginModule;
  context: IPluginContext;
}
