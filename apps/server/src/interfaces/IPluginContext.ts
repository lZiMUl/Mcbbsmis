import type { IPluginLogger } from './IPluginLogger';
import type { IPluginToolRegistry } from './IPluginToolRegistry';

export interface IPluginContext {
  name: string;
  version: number[];
  rootPath: string;
  logger: IPluginLogger;
  tools: IPluginToolRegistry;
}
