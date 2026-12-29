import type { TPluginCommandGroupCallback } from '../types/TPluginCommandGroupCallback';
import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';
import type { TPluginCommandOptionValue } from '../types/TPluginCommandOptionValue';
import type { IPluginCommandOptions } from './IPluginCommandOptions';
import type { IPluginCommandSubcommands } from './IPluginCommandSubcommands';

export interface IPluginCommand {
  description: (description: string) => IPluginCommand;
  version: (version: number[]) => IPluginCommand;
  getVersion: () => string;
  option: (
    flags: string,
    description: string,
    defaultValue?: TPluginCommandOptionValue
  ) => IPluginCommand;
  commandGroup: (
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ) => void;
  execute: (handler: TPluginCommandHandler) => IPluginCommand;
  opts: (content: string | null) => IPluginCommandOptions;
  subcmds: (content: string | null) => IPluginCommandSubcommands;
}
