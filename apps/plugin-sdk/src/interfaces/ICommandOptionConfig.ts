import type { TPluginCommandOptionValue } from '../types/TPluginCommandOptionValue';

export interface ICommandOptionConfig {
  flags: string;
  description: string;
  defaultValue: TPluginCommandOptionValue | undefined;
}
