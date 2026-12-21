import type { IPluginTool } from './IPluginTool';
import type { IPluginToolInfo } from './IPluginToolInfo';

export interface IPluginToolRegistry {
  register: (tool: IPluginTool) => void;
  unregister: (name: string) => boolean;
  has: (name: string) => boolean;
  list: () => IPluginToolInfo[];
  execute: (name: string, input: unknown) => Promise<unknown>;
}
