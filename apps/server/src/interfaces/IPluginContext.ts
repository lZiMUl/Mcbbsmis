import type { IPluginLogger } from './IPluginLogger';
import type { IPluginToolRegistry } from './IPluginToolRegistry';

export interface IPluginContext {
  name: string;
  version: string;
  rootPath: string;
  logger: IPluginLogger;
  tools: IPluginToolRegistry;
}
