import type { TNamePredicate } from '../types/TNamePredicate';
import type { IPluginTool } from './IPluginTool';
import type { IPluginToolInfo } from './IPluginToolInfo';

export interface IPluginToolRegistry {
  register: (tool: IPluginTool) => void;
  unregister: TNamePredicate;
  has: TNamePredicate;
  list: () => IPluginToolInfo[];
  execute: (name: string, input: unknown) => Promise<unknown>;
}
