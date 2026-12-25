import type { IPluginCommand } from './IPluginCommand';
import type { IPluginCommandInfo } from './IPluginCommandInfo';

export interface IPluginCommandRegistry {
  register: (name: string) => IPluginCommand;
  unregister: (name: string) => boolean;
  has: (name: string) => boolean;
  list: () => IPluginCommandInfo[];
}
