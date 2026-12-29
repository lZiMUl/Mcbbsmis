import type { TPluginCommandOptionValue } from '../types/TPluginCommandOptionValue';

export interface IPluginCommandOptionDefinition {
  flags: string;
  short: string | null;
  long: string | null;
  key: string;
  description: string;
  defaultValue: TPluginCommandOptionValue;
  takesValue: boolean;
}
