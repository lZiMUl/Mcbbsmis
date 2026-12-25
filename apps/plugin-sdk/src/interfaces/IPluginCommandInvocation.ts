import type { IPluginCommandOptions } from './IPluginCommandOptions';
import type { IPluginCommandSubcommands } from './IPluginCommandSubcommands';

export interface IPluginCommandInvocation {
  name: string;
  content: string;
  options: IPluginCommandOptions;
  subcommands: IPluginCommandSubcommands;
  sendMessage: (message: string) => void;
}
