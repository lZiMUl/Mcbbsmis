import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';

export interface ICommandSubcommandConfig {
  name: string;
  description: string;
  handler: TPluginCommandHandler | null;
  subcommands: ICommandSubcommandConfig[];
  isGroup: boolean;
}
