import type { TNamePredicate } from '../types/TNamePredicate';
import type { IPluginCommand } from './IPluginCommand';
import type { IPluginCommandInfo } from './IPluginCommandInfo';

export interface IPluginCommandRegistry {
  register: (name: string) => IPluginCommand;
  unregister: TNamePredicate;
  has: TNamePredicate;
  list: () => IPluginCommandInfo[];
}
