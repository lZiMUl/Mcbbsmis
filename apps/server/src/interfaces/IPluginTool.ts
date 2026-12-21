import type { TPluginToolExecutor } from '../types/TPluginToolExecutor';

export interface IPluginTool {
  name: string;
  description?: string;
  execute: TPluginToolExecutor;
}
