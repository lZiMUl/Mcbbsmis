import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import pino, { DestinationStream, Logger, LoggerOptions } from 'pino';

function findRepositoryRoot(startPath: string): string {
  let currentPath: string = resolve(startPath);

  while (true) {
    const packageJsonPath: string = join(currentPath, 'package.json');
    const turboJsonPath: string = join(currentPath, 'turbo.json');
    if (existsSync(packageJsonPath) && existsSync(turboJsonPath)) {
      return currentPath;
    }

    const parentPath: string = dirname(currentPath);
    if (parentPath === currentPath) {
      return resolve(startPath);
    }
    currentPath = parentPath;
  }
}

const REPOSITORY_ROOT_PATH: string = findRepositoryRoot(process.cwd());
const DEFAULT_LOG_DIR_PATH: string = resolve(REPOSITORY_ROOT_PATH, 'logs');
const CONFIGURED_LOG_DIR: string | undefined = process.env.LOG_DIR?.trim();
const LOG_DIR_PATH: string =
  CONFIGURED_LOG_DIR && CONFIGURED_LOG_DIR.length > 0
    ? resolve(CONFIGURED_LOG_DIR)
    : DEFAULT_LOG_DIR_PATH;
const LOG_LEVEL: string = process.env.LOG_LEVEL?.trim() || 'info';
const IS_TEST_ENVIRONMENT: boolean = Boolean(process.env.VITEST);
const LOG_FILE_NAME: string = 'mcbbsmis.client.log';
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
  'headers.cookie',
  'headers.authorization',
  '*.headers.cookie',
  '*.headers.authorization',
  'req.headers.cookie',
  'req.headers.authorization'
];

const LEVEL_LABELS: Record<number, string> = {
  10: 'TRACE',
  20: 'DEBUG',
  30: 'INFO',
  40: 'WARN',
  50: 'ERROR',
  60: 'FATAL'
};
const CONSOLE_IGNORED_KEYS: Set<string> = new Set([
  'level',
  'time',
  'msg',
  'name',
  'stack',
  'pid',
  'hostname'
]);

function formatTimestamp(timestamp: number): string {
  const date: Date = new Date(timestamp);
  const pad: (value: number) => string = (value: number): string =>
    String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatConsoleLine(line: string): string {
  let record: Record<string, unknown>;
  try {
    record = JSON.parse(line) as Record<string, unknown>;
  } catch {
    return line;
  }

  const levelValue: number =
    typeof record.level === 'number' ? record.level : 30;
  const levelLabel: string = LEVEL_LABELS[levelValue] ?? 'INFO';
  const timeLabel: string =
    typeof record.time === 'number' ? formatTimestamp(record.time) : '';
  const nameLabel: string =
    typeof record.name === 'string' ? `[${record.name}] ` : '';
  const rawMessage: unknown = record.msg;
  const message: string =
    typeof rawMessage === 'string'
      ? rawMessage
      : rawMessage === null
        ? ''
        : typeof rawMessage === 'undefined'
          ? ''
          : JSON.stringify(rawMessage);
  const extraRecord: Record<string, unknown> = Object.fromEntries(
    Object.entries(record).filter(
      ([key]: [string, unknown]): boolean => !CONSOLE_IGNORED_KEYS.has(key)
    )
  );
  const extraText: string =
    Object.keys(extraRecord).length > 0
      ? ` ${JSON.stringify(extraRecord)}`
      : '';
  const stackText: string =
    typeof record.stack === 'string' ? `\n${record.stack}` : '';

  return `[${timeLabel}] ${levelLabel} ${nameLabel}${message}${extraText}${stackText}`;
}

const CONSOLE_DESTINATION: DestinationStream = {
  write(line: string): void {
    const parts: string[] = line.split('\n');
    for (const part of parts) {
      if (part.trim().length === 0) {
        continue;
      }
      process.stdout.write(`${formatConsoleLine(part)}\n`);
    }
  }
};

const LOGGER_OPTIONS: LoggerOptions = {
  name: 'mcbbsmis-client',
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

  const fileDestination: DestinationStream = pino.destination({
    dest: resolve(LOG_DIR_PATH, LOG_FILE_NAME),
    sync: true,
    mkdir: true
  });

  return pino(
    LOGGER_OPTIONS,
    pino.multistream([
      { level: 'trace', stream: CONSOLE_DESTINATION },
      { level: 'trace', stream: fileDestination }
    ])
  );
}

export const LOGGER: Logger = createLogger();
