import type { IPluginDescriptor } from './IPluginDescriptor';
import type { IPluginErrorInfo } from './IPluginErrorInfo';

export interface IPluginDiscoveryResult {
  plugins: IPluginDescriptor[];
  errors: IPluginErrorInfo[];
}
