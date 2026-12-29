import type { IPluginConfigs } from './IPluginConfigs';
import type { IPluginChat } from './IPluginChat';
import type { IPluginDanmaku } from './IPluginDanmaku';
import type { IPluginInterceptorRegistry } from './IPluginInterceptorRegistry';
import type { IPluginLogger } from './IPluginLogger';
import type { IPluginToolRegistry } from './IPluginToolRegistry';

export interface IPluginRuntimeContext {
  name: string;
  version: number[];
  rootPath: string;
  logger: IPluginLogger;
  tools: IPluginToolRegistry;
  intercept: IPluginInterceptorRegistry;
  danmaku: IPluginDanmaku;
  chat: IPluginChat;
  configs: IPluginConfigs;
}
