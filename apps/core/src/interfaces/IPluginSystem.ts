import type { IPluginConfig } from './IPluginConfig';
import type { IPluginLogger } from './IPluginLogger';

export interface IPluginSystem {
  logger: IPluginLogger;
  config: IPluginConfig;
}
