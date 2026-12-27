import type { TPluginLogHandler } from '../types/TPluginLogHandler';

export interface IPluginLogger {
  debug: TPluginLogHandler;
  info: TPluginLogHandler;
  warn: TPluginLogHandler;
  error: TPluginLogHandler;
}
