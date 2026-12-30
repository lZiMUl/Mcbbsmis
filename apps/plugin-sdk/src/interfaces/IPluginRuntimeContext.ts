import type { IPluginInfo } from './IPluginInfo';
import type { IPluginInterceptorRegistry } from './IPluginInterceptorRegistry';
import type { IPluginMessage } from './IPluginMessage';
import type { IPluginPath } from './IPluginPath';
import type { IPluginSystem } from './IPluginSystem';
import type { IPluginToolRegistry } from './IPluginToolRegistry';

export interface IPluginRuntimeContext {
  info: IPluginInfo;
  path: IPluginPath;
  system: IPluginSystem;
  tools: IPluginToolRegistry;
  intercept: IPluginInterceptorRegistry;
  message: IPluginMessage;
}
