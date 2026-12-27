import type { IPluginRuntimeContext } from '../interfaces/IPluginRuntimeContext';

export type TPluginHook = (
  context: IPluginRuntimeContext
) => void | Promise<void>;
