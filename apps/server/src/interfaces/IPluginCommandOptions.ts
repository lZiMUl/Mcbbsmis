import type { TPluginCommandOptionValue } from '../types/TPluginCommandOptionValue';

export interface IPluginCommandOptions {
  [flag: string]: TPluginCommandOptionValue | undefined;
}
