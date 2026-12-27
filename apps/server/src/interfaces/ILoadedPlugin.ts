import type { IPluginDescriptor } from './IPluginDescriptor';
import type { IPluginModule } from './IPluginModule';
import type { IPluginContext } from './IPluginContext';

export interface ILoadedPlugin {
  descriptor: IPluginDescriptor;
  module: IPluginModule;
  context: IPluginContext;
}
