import type { IPluginCommandDefinition } from './IPluginCommandDefinition';

export interface IRegisteredCommand {
  owner: string;
  definition: IPluginCommandDefinition;
}
