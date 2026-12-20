import pino from 'pino';
import type { DestinationStream, Logger, LoggerOptions } from 'pino';

function findRepositoryRoot(
  startPath: string,
  fs: typeof import('node:fs'),
  pathModule: typeof import('node:path')
): string {
  let currentPath: string = pathModule.resolve(startPath);

  while (true) {
    const packageJsonPath: string = pathModule.join(
      currentPath,
      'package.json'
    );
    const turboJsonPath: string = pathModule.join(currentPath, 'turbo.json');
    if (fs.existsSync(packageJsonPath) && fs.existsSync(turboJsonPath)) {
      return currentPath;
    }

    const parentPath: string = pathModule.dirname(currentPath);
    if (parentPath === currentPath) {
      return pathModule.resolve(startPath);
    }
    currentPath = parentPath;
  }
}

const LOG_LEVEL: string =
  (typeof process !== 'undefined' && process.env.LOG_LEVEL?.trim()) || 'info';
const IS_TEST_ENVIRONMENT: boolean =
  typeof process !== 'undefined' && Boolean(process.env.VITEST);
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

  const getBuiltinModule: typeof process.getBuiltinModule | undefined =
    typeof process !== 'undefined' &&
    typeof process.getBuiltinModule === 'function'
      ? process.getBuiltinModule
      : void 0;

  if (typeof window !== 'undefined' || getBuiltinModule === void 0) {
    return pino({
      ...LOGGER_OPTIONS,
      browser: {
        asObject: true
      }
    });
  }

  const fs: typeof import('node:fs') = getBuiltinModule(
    'node:fs'
  ) as typeof import('node:fs');
  const pathModule: typeof import('node:path') = getBuiltinModule(
    'node:path'
  ) as typeof import('node:path');
  const repositoryRootPath: string = findRepositoryRoot(
    process.cwd(),
    fs,
    pathModule
  );
  const configuredLogDir: string | undefined = process.env.LOG_DIR?.trim();
  const logDirPath: string =
    configuredLogDir && configuredLogDir.length > 0
      ? pathModule.resolve(configuredLogDir)
      : pathModule.resolve(repositoryRootPath, 'logs');

  fs.mkdirSync(logDirPath, { recursive: true });

  const fileDestination: DestinationStream = pino.destination({
    dest: pathModule.resolve(logDirPath, LOG_FILE_NAME),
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
