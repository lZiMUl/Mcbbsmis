import type { IPluginContext } from '../interfaces/IPluginContext';

export type TPluginHook = (context: IPluginContext) => void | Promise<void>;
