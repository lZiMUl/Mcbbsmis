import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';

export interface IPluginCommandSubcommandDefinition {
  name: string;
  description: string;
  handler: TPluginCommandHandler | null;
  subcommands: IPluginCommandSubcommandDefinition[];
}
