import type { IPluginTool } from './IPluginTool';
import type { TPluginHook } from '../types/TPluginHook';

export interface IPluginModule {
  onLoad?: TPluginHook;
  onEnable?: TPluginHook;
  onDisable?: TPluginHook;
  onUnload?: TPluginHook;
  tools?: IPluginTool[];
}
