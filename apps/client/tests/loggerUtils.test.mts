import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const pinoMocks = vi.hoisted(
  (): {
    pinoFn: ReturnType<typeof vi.fn> & {
      destination: ReturnType<typeof vi.fn>;
      multistream: ReturnType<typeof vi.fn>;
      transport: ReturnType<typeof vi.fn>;
    };
  } => {
    const pinoFn = vi.fn((options: unknown, stream?: unknown) => ({
      kind: 'logger',
      options,
      stream
    })) as ReturnType<typeof vi.fn> & {
      destination: ReturnType<typeof vi.fn>;
      multistream: ReturnType<typeof vi.fn>;
      transport: ReturnType<typeof vi.fn>;
    };
    pinoFn.destination = vi.fn((options: unknown) => ({
      kind: 'destination',
      options
    }));
    pinoFn.multistream = vi.fn((streams: unknown) => ({
      kind: 'multistream',
      streams
    }));
    pinoFn.transport = vi.fn((options: unknown) => ({
      kind: 'transport',
      options
    }));
    return { pinoFn };
  }
);

vi.mock('pino', (): { default: typeof pinoMocks.pinoFn } => ({
  default: pinoMocks.pinoFn
}));

const ORIGINAL_GET_BUILTIN_MODULE_DESCRIPTOR: PropertyDescriptor | undefined =
  Object.getOwnPropertyDescriptor(process, 'getBuiltinModule');

function restoreGetBuiltinModule(): void {
  if (ORIGINAL_GET_BUILTIN_MODULE_DESCRIPTOR === undefined) {
    delete (process as unknown as { getBuiltinModule?: unknown })
      .getBuiltinModule;
    return;
  }
  Object.defineProperty(
    process,
    'getBuiltinModule',
    ORIGINAL_GET_BUILTIN_MODULE_DESCRIPTOR
  );
}

function setGetBuiltinModule(value: unknown): void {
  Object.defineProperty(process, 'getBuiltinModule', {
    configurable: true,
    writable: true,
    value
  });
}

afterEach((): void => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
  restoreGetBuiltinModule();
});

describe('LoggerUtils', (): void => {
  it('should create a silent pino logger under the Vitest environment', async (): Promise<void> => {
    const loggerModule: typeof import('../src/utils/LoggerUtils') =
      await import('../src/utils/LoggerUtils');

    expect(pinoMocks.pinoFn).toHaveBeenCalledTimes(1);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith({
      name: 'mcbbsmis-client',
      level: 'silent',
      redact: {
        paths: expect.arrayContaining([
          'password',
          'token',
          'cookie',
          'authorization',
          'headers.cookie',
          'headers.authorization'
        ]),
        censor: '[REDACTED]'
      }
    });
    expect(pinoMocks.pinoFn.destination).not.toHaveBeenCalled();
    expect(pinoMocks.pinoFn.multistream).not.toHaveBeenCalled();
    expect(pinoMocks.pinoFn.transport).not.toHaveBeenCalled();
    expect(loggerModule.LOGGER).toEqual({
      kind: 'logger',
      options: expect.objectContaining({ level: 'silent' }),
      stream: undefined
    });
  });

  it('should write to a pino-pretty transport and file destination on the node runtime outside tests', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    vi.stubEnv('LOG_DIR', 'custom-logs');
    vi.stubEnv('LOG_LEVEL', 'info');
    const fakeFs: {
      existsSync: ReturnType<typeof vi.fn>;
      mkdirSync: ReturnType<typeof vi.fn>;
    } = {
      existsSync: vi.fn(
        (target: string): boolean =>
          target.endsWith('package.json') || target.endsWith('turbo.json')
      ),
      mkdirSync: vi.fn()
    };
    const getBuiltinModuleMock = vi.fn((id: string): unknown => {
      if (id === 'node:fs') {
        return fakeFs;
      }
      if (id === 'node:path') {
        return path;
      }
      throw new Error(`Unexpected builtin module: ${id}`);
    });
    setGetBuiltinModule(getBuiltinModuleMock);

    const loggerModule: typeof import('../src/utils/LoggerUtils') =
      await import('../src/utils/LoggerUtils');
    const expectedLogDir: string = path.resolve('custom-logs');
    const expectedLogFile: string = path.resolve(
      expectedLogDir,
      'mcbbsmis.client.log'
    );

    expect(getBuiltinModuleMock).toHaveBeenCalledWith('node:fs');
    expect(getBuiltinModuleMock).toHaveBeenCalledWith('node:path');
    expect(fakeFs.mkdirSync).toHaveBeenCalledWith(expectedLogDir, {
      recursive: true
    });
    expect(pinoMocks.pinoFn.destination).toHaveBeenCalledWith({
      dest: expectedLogFile,
      sync: true,
      mkdir: true
    });
    expect(pinoMocks.pinoFn.transport).toHaveBeenCalledWith({
      target: 'pino-pretty',
      options: {
        colorize: true,
        ignore: 'pid,hostname',
        translateTime: 'SYS:standard'
      }
    });
    expect(pinoMocks.pinoFn.multistream).toHaveBeenCalledTimes(1);
    const multistreamArgs: unknown =
      pinoMocks.pinoFn.multistream.mock.calls[0]?.[0];
    expect(multistreamArgs).toEqual([
      {
        level: 'trace',
        stream: {
          kind: 'transport',
          options: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              ignore: 'pid,hostname',
              translateTime: 'SYS:standard'
            }
          }
        }
      },
      {
        level: 'trace',
        stream: { kind: 'destination', options: expect.any(Object) }
      }
    ]);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith(
      {
        name: 'mcbbsmis-client',
        level: 'info',
        redact: expect.objectContaining({ censor: '[REDACTED]' })
      },
      { kind: 'multistream', streams: expect.any(Array) }
    );
    expect(loggerModule.LOGGER).toEqual({
      kind: 'logger',
      options: expect.objectContaining({ name: 'mcbbsmis-client' }),
      stream: { kind: 'multistream', streams: expect.any(Array) }
    });
  });

  it('should use the browser logger when no node builtin module loader is available', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    vi.stubEnv('LOG_LEVEL', 'debug');
    setGetBuiltinModule(undefined);

    const loggerModule: typeof import('../src/utils/LoggerUtils') =
      await import('../src/utils/LoggerUtils');

    expect(pinoMocks.pinoFn).toHaveBeenCalledTimes(1);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith({
      name: 'mcbbsmis-client',
      level: 'debug',
      redact: expect.objectContaining({ censor: '[REDACTED]' }),
      browser: { asObject: true }
    });
    expect(pinoMocks.pinoFn.destination).not.toHaveBeenCalled();
    expect(loggerModule.LOGGER).toEqual({
      kind: 'logger',
      options: expect.objectContaining({
        browser: { asObject: true },
        level: 'debug'
      }),
      stream: undefined
    });
  });
});
