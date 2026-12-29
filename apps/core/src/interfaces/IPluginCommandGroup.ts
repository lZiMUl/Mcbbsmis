import type { TPluginCommandGroupCallback } from '../types/TPluginCommandGroupCallback';
import type { TPluginCommandHandler } from '../types/TPluginCommandHandler';

export interface IPluginCommandGroup {
  description: (description: string) => void;
  execute: (handler: TPluginCommandHandler) => void;
  subCommand: (
    name: string,
    description: string,
    handler?: TPluginCommandHandler
  ) => void;
  commandGroup: (
    name: string,
    description: string,
    callback: TPluginCommandGroupCallback
  ) => void;
}
