import type { IPluginCommandOptions } from './IPluginCommandOptions';
import type { IPluginCommandSubcommands } from './IPluginCommandSubcommands';

export interface IParsedCommandContent {
  options: IPluginCommandOptions;
  subcommands: IPluginCommandSubcommands;
  help: boolean;
}
