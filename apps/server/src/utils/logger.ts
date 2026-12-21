import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

import pino, { DestinationStream, Logger, LoggerOptions } from 'pino';

const DEFAULT_LOG_DIR_PATH: string = resolve(
  homedir(),
  '.local',
  'state',
  'mcbbsmis',
  'logs'
);
const CONFIGURED_LOG_DIR: string | undefined = process.env.LOG_DIR?.trim();
const LOG_DIR_PATH: string =
  CONFIGURED_LOG_DIR && CONFIGURED_LOG_DIR.length > 0
    ? resolve(CONFIGURED_LOG_DIR)
    : DEFAULT_LOG_DIR_PATH;
const LOG_LEVEL: string = process.env.LOG_LEVEL?.trim() || 'info';
const IS_TEST_ENVIRONMENT: boolean = Boolean(process.env.VITEST);

function formatStartupTimestamp(date: Date): string {
  const pad: (value: number) => string = (value: number): string =>
    String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

const LOG_FILE_NAME: string = `mcbbsmis.server-${formatStartupTimestamp(new Date())}.log`;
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
  name: 'mcbbsmis-server',
  level: LOG_LEVEL,
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]'
  }
};

function createLogger(): Logger {
  if (IS_TEST_ENVIRONMENT) {
    return pino({
      ...LOGGER_OPTIONS,
      level: 'silent'
    });
  }

  mkdirSync(LOG_DIR_PATH, { recursive: true });

  const consoleDestination: DestinationStream = pino.transport({
    target: 'pino-pretty',
    options: {
      colorize: true,
      ignore: 'pid,hostname',
      translateTime: 'SYS:standard'
    }
  }) as unknown as DestinationStream;

  const fileDestination: DestinationStream = pino.destination({
    dest: resolve(LOG_DIR_PATH, LOG_FILE_NAME),
    sync: true,
    mkdir: true
  });

  return pino(
    LOGGER_OPTIONS,
    pino.multistream([
      { level: 'trace', stream: consoleDestination },
      { level: 'trace', stream: fileDestination }
    ])
  );
}

export const LOGGER: Logger = createLogger();
