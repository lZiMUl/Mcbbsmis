import type { IPluginConfigs } from './IPluginConfigs';
import type { IPluginLogger } from './IPluginLogger';

export interface IPluginSystem {
  logger: IPluginLogger;
  configs: IPluginConfigs;
}
