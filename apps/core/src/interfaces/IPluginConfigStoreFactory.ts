import type { IPluginConfigStore } from './IPluginConfigStore';

export interface IPluginConfigStoreFactory {
  createStore(name?: string, format?: string): IPluginConfigStore;
}
