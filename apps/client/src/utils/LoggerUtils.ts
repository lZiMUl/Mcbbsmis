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

  const consoleDestination: DestinationStream = pino.transport({
    target: 'pino-pretty',
    options: {
      colorize: true,
      ignore: 'pid,hostname',
      translateTime: 'SYS:standard'
    }
  }) as unknown as DestinationStream;

  const fileDestination: DestinationStream = pino.destination({
    dest: pathModule.resolve(logDirPath, LOG_FILE_NAME),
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
