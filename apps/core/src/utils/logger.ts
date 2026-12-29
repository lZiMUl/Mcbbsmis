import { writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

import pino, { DestinationStream, Logger, LoggerOptions } from 'pino';
import { prettyFactory } from 'pino-pretty';

import {
  createRotatingFileDestination,
  IRotatingFileDestination
} from './rotatingFileDestination';

const CONFIGURED_LOG_DIR: string | undefined = process.env.LOG_DIR?.trim();
const LOG_DIR_PATH: string =
  CONFIGURED_LOG_DIR && CONFIGURED_LOG_DIR.length > 0
    ? resolve(CONFIGURED_LOG_DIR)
    : resolve(homedir(), '.local', 'state', 'mcbbsmis', 'logs');
const LOG_LEVEL: string = process.env.LOG_LEVEL?.trim() || 'info';
const IS_TEST_ENVIRONMENT: boolean = Boolean(process.env.VITEST);

function parsePositiveInteger(
  value: string | undefined,
  fallback: number
): number {
  if (!value) {
    return fallback;
  }
  const parsed: number = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const LOG_MAX_SIZE_BYTES: number = parsePositiveInteger(
  process.env.LOG_MAX_SIZE_BYTES,
  10 * 1024 * 1024
);
const LOG_MAX_FILES: number = parsePositiveInteger(
  process.env.LOG_MAX_FILES,
  5
);
const LOG_BASE_NAME: string = 'mcbbsmis.core';
const REDACT_PATHS: string[] = [
  'password',
  'token',
  'cookie',
  'authorization',
  '*.password',
  '*.token',
  '*.cookie',
  '*.authorization',
  '*.cookies',
  '*.sessdata',
  '*.bili_jct',
  'req.headers.cookie',
  'req.headers.authorization'
];

const LOGGER_OPTIONS: LoggerOptions = {
  name: 'mcbbsmis-core',
  level: LOG_LEVEL,
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]'
  }
};

function handleFileLoggerError(error: Error): void {
  console.error('[mcbbsmis-core] file logger error', error);
}

let closeFileLogger: (() => void) | undefined = void 0;

function registerShutdownFlush(
  fileDestination: IRotatingFileDestination
): void {
  function flushOnExit(): void {
    fileDestination.flush();
  }
  process.once('beforeExit', flushOnExit);

  let closing: boolean = false;
  closeFileLogger = function closeOnShutdown(): void {
    if (closing) {
      return;
    }
    closing = true;
    fileDestination.close();
  };
}

export function closeLogger(): void {
  const close: (() => void) | undefined = closeFileLogger;
  if (close !== void 0) {
    close();
  }
}

function createLogger(): Logger {
  if (IS_TEST_ENVIRONMENT) {
    return pino({
      ...LOGGER_OPTIONS,
      level: 'silent'
    });
  }

  const formatConsoleLine: (line: string) => string = prettyFactory({
    colorize: true,
    ignore: 'pid,hostname',
    translateTime: 'SYS:mm/dd/yyyy HH:MM:ss'
  });

  // Write console logs synchronously so output emitted before an interactive
  // prompt is fully rendered before the prompt appears.
  const consoleDestination: DestinationStream = {
    write(line: string): void {
      let formatted: string;
      try {
        formatted = formatConsoleLine(line);
      } catch {
        formatted = line;
      }
      writeSync(
        process.stdout.fd,
        formatted.endsWith('\n') ? formatted : `${formatted}\n`
      );
    }
  };

  // Async (sync: false) file writes keep high-frequency logs off the event loop.
  const fileDestination: IRotatingFileDestination =
    createRotatingFileDestination({
      dir: LOG_DIR_PATH,
      baseName: LOG_BASE_NAME,
      maxSizeBytes: LOG_MAX_SIZE_BYTES,
      maxFiles: LOG_MAX_FILES,
      sync: false
    });
  (
    fileDestination.stream as IRotatingFileDestination['stream'] & {
      on: (event: string, listener: (error: Error) => void) => void;
    }
  ).on('error', handleFileLoggerError);

  const logger: Logger = pino(
    LOGGER_OPTIONS,
    pino.multistream([
      { level: 'trace', stream: consoleDestination },
      { level: 'trace', stream: fileDestination.stream }
    ])
  );

  // Pino's flush() walks the multistream's flushSync(), which does not reach
  // SonicBoom's async flush(); wire the file destination into flush/close instead.
  const originalFlush: (callback?: (error?: Error) => void) => void =
    logger.flush.bind(logger);
  logger.flush = function flush(callback?: (error?: Error) => void): void {
    fileDestination.flush((error?: Error): void => {
      if (error) {
        if (callback) {
          callback(error);
        }
        return;
      }
      originalFlush(callback);
    });
  };

  registerShutdownFlush(fileDestination);
  return logger;
}

export const LOGGER: Logger = createLogger();
