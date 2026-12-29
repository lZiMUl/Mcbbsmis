import type { IPluginCommandInvocation } from '../interfaces/IPluginCommandInvocation';

export type TPluginCommandHandler = (
  invocation: IPluginCommandInvocation
) => void | Promise<void>;
