import type { IPluginTool } from './IPluginTool';

export interface IRegisteredTool {
  owner: string;
  tool: IPluginTool;
}
