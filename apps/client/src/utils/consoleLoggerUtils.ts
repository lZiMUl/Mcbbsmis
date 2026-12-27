import type { IConsoleLogger } from '../interfaces/IConsoleLogger';
import type { TConsoleMethod } from '../types/TConsoleMethod';

const IS_TEST_ENVIRONMENT: boolean =
  typeof process !== typeof void 0 && Boolean(process.env.VITEST);

function writeConsole(method: TConsoleMethod, args: unknown[]): void {
  if (IS_TEST_ENVIRONMENT) {
    return;
  }

  console[method](...args);
}

function logError(...args: unknown[]): void {
  writeConsole('error', args);
}

function logInfo(...args: unknown[]): void {
  writeConsole('info', args);
}

function logWarn(...args: unknown[]): void {
  writeConsole('warn', args);
}

function logDebug(...args: unknown[]): void {
  writeConsole('debug', args);
}

export const LOGGER: IConsoleLogger = {
  error: logError,
  info: logInfo,
  warn: logWarn,
  debug: logDebug
};
