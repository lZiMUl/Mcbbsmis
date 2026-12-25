import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';
import type { IPluginCommandOptionDefinition } from './IPluginCommandOptionDefinition';
import type { IPluginCommandSubcommandDefinition } from './IPluginCommandSubcommandDefinition';

export interface IPluginCommandDefinition {
  name: string;
  description: string;
  version: number[];
  options: IPluginCommandOptionDefinition[];
  subcommands: IPluginCommandSubcommandDefinition[];
  handler: TPluginCommandHandler | null;
}
