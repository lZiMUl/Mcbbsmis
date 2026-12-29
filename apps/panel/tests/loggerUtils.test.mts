import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const pinoMocks = vi.hoisted(
  (): {
    pinoFn: ReturnType<typeof vi.fn> & {
      destination: ReturnType<typeof vi.fn>;
      multistream: ReturnType<typeof vi.fn>;
    };
  } => {
    const pinoFn = vi.fn((options: unknown, stream?: unknown) => ({
      kind: 'logger',
      options,
      stream
    })) as ReturnType<typeof vi.fn> & {
      destination: ReturnType<typeof vi.fn>;
      multistream: ReturnType<typeof vi.fn>;
    };
    pinoFn.destination = vi.fn((options: unknown) => ({
      kind: 'destination',
      options,
      write: vi.fn()
    }));
    pinoFn.multistream = vi.fn((streams: unknown) => ({
      kind: 'multistream',
      streams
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
  if (ORIGINAL_GET_BUILTIN_MODULE_DESCRIPTOR === void 0) {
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
    const loggerModule: typeof import('../src/utils/loggerUtils') =
      await import('../src/utils/loggerUtils');

    expect(pinoMocks.pinoFn).toHaveBeenCalledTimes(1);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith({
      name: 'mcbbsmis-panel',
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
    expect(loggerModule.LOGGER).toEqual({
      kind: 'logger',
      options: expect.objectContaining({ level: 'silent' }),
      stream: void 0
    });
  });

  it('should write to a console and file destination on the node runtime outside tests', async (): Promise<void> => {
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
      if (id === 'node:os') {
        return { homedir: (): string => '/home/tester' };
      }
      throw new Error(`Unexpected builtin module: ${id}`);
    });
    setGetBuiltinModule(getBuiltinModuleMock);

    const loggerModule: typeof import('../src/utils/loggerUtils') =
      await import('../src/utils/loggerUtils');
    const expectedLogDir: string = path.resolve('custom-logs');

    expect(getBuiltinModuleMock).toHaveBeenCalledWith('node:fs');
    expect(getBuiltinModuleMock).toHaveBeenCalledWith('node:path');
    expect(getBuiltinModuleMock).toHaveBeenCalledWith('node:os');
    expect(fakeFs.mkdirSync).toHaveBeenCalledWith(expectedLogDir, {
      recursive: true
    });
    expect(pinoMocks.pinoFn.destination).toHaveBeenCalledWith({
      dest: expect.any(String),
      sync: true,
      mkdir: true
    });
    const destinationArguments: unknown =
      pinoMocks.pinoFn.destination.mock.calls[0]?.[0];
    const logFilePath: string = (destinationArguments as { dest: string }).dest;
    expect(path.dirname(logFilePath)).toBe(expectedLogDir);
    expect(path.basename(logFilePath)).toMatch(
      /^mcbbsmis\.panel-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.log$/
    );
    expect(pinoMocks.pinoFn.multistream).toHaveBeenCalledTimes(1);
    const multistreamArgs: unknown =
      pinoMocks.pinoFn.multistream.mock.calls[0]?.[0];
    expect(multistreamArgs).toEqual([
      {
        level: 'trace',
        stream: expect.objectContaining({ write: expect.any(Function) })
      },
      {
        level: 'trace',
        stream: expect.objectContaining({ write: expect.any(Function) })
      }
    ]);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith(
      {
        name: 'mcbbsmis-panel',
        level: 'info',
        redact: expect.objectContaining({ censor: '[REDACTED]' })
      },
      { kind: 'multistream', streams: expect.any(Array) }
    );
    expect(loggerModule.LOGGER).toEqual({
      kind: 'logger',
      options: expect.objectContaining({ name: 'mcbbsmis-panel' }),
      stream: { kind: 'multistream', streams: expect.any(Array) }
    });
  });

  it('should default the log directory to the user home .local directory when LOG_DIR is empty', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    vi.stubEnv('LOG_DIR', '');
    vi.stubEnv('LOG_LEVEL', 'info');
    const fakeFs: {
      existsSync: ReturnType<typeof vi.fn>;
      mkdirSync: ReturnType<typeof vi.fn>;
    } = {
      existsSync: vi.fn((): boolean => true),
      mkdirSync: vi.fn()
    };
    const getBuiltinModuleMock = vi.fn((id: string): unknown => {
      if (id === 'node:fs') {
        return fakeFs;
      }
      if (id === 'node:path') {
        return path;
      }
      if (id === 'node:os') {
        return { homedir: (): string => '/home/tester' };
      }
      throw new Error(`Unexpected builtin module: ${id}`);
    });
    setGetBuiltinModule(getBuiltinModuleMock);

    await import('../src/utils/loggerUtils');
    const expectedLogDir: string = path.resolve(
      '/home/tester',
      '\.local',
      'state',
      'mcbbsmis',
      'logs'
    );
    expect(fakeFs.mkdirSync).toHaveBeenCalledWith(expectedLogDir, {
      recursive: true
    });
    expect(pinoMocks.pinoFn.destination).toHaveBeenCalledWith({
      dest: expect.any(String),
      sync: true,
      mkdir: true
    });
    const destinationArguments: unknown =
      pinoMocks.pinoFn.destination.mock.calls[0]?.[0];
    const logFilePath: string = (destinationArguments as { dest: string }).dest;
    expect(path.dirname(logFilePath)).toBe(expectedLogDir);
    expect(path.basename(logFilePath)).toMatch(
      /^mcbbsmis\.panel-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.log$/
    );
  });

  it('should use the browser logger when no node builtin module loader is available', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    vi.stubEnv('LOG_LEVEL', 'debug');
    setGetBuiltinModule(void 0);

    const loggerModule: typeof import('../src/utils/loggerUtils') =
      await import('../src/utils/loggerUtils');

    expect(pinoMocks.pinoFn).toHaveBeenCalledTimes(1);
    expect(pinoMocks.pinoFn).toHaveBeenCalledWith({
      name: 'mcbbsmis-panel',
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
      stream: void 0
    });
  });

  it('should format console output through the console destination stream', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    const fakeFs: {
      existsSync: ReturnType<typeof vi.fn>;
      mkdirSync: ReturnType<typeof vi.fn>;
    } = {
      existsSync: vi.fn((): boolean => true),
      mkdirSync: vi.fn()
    };
    setGetBuiltinModule(
      vi.fn((id: string): unknown => {
        if (id === 'node:fs') {
          return fakeFs;
        }
        if (id === 'node:os') {
          return { homedir: (): string => '/home/tester' };
        }
        return path;
      })
    );
    const stdoutWriteMock = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation((): boolean => true);

    await import('../src/utils/loggerUtils');

    const multistreamArgs: unknown =
      pinoMocks.pinoFn.multistream.mock.calls[0]?.[0];
    const streams: Array<{ stream: { write: (line: string) => void } }> =
      multistreamArgs as Array<{ stream: { write: (line: string) => void } }>;
    const consoleStream = streams[0]?.stream;
    expect(consoleStream).toBeDefined();

    consoleStream?.write(
      '{"level":50,"time":1700000000000,"name":"mcbbsmis-panel","msg":"boom","err":{"code":1},"stack":"Error: boom"}\n'
    );
    expect(stdoutWriteMock).toHaveBeenCalledTimes(1);
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toContain(
      'ERROR [mcbbsmis-panel] boom'
    );
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toContain('{"err":{"code":1}}');
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toContain('\nError: boom\n');

    stdoutWriteMock.mockClear();
    consoleStream?.write('not-json-line\n');
    expect(stdoutWriteMock).toHaveBeenCalledWith('not-json-line\n');

    stdoutWriteMock.mockClear();
    consoleStream?.write('\n');
    expect(stdoutWriteMock).not.toHaveBeenCalled();

    stdoutWriteMock.mockClear();
    consoleStream?.write('{"level":999,"msg":{"nested":true}}');
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toContain(
      'INFO {"nested":true}'
    );

    stdoutWriteMock.mockClear();
    consoleStream?.write('{"level":30,"msg":null}');
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toBe('[] INFO \n');

    stdoutWriteMock.mockClear();
    consoleStream?.write('{"level":20,"msg":"no time"}');
    expect(stdoutWriteMock.mock.calls[0]?.[0]).toBe('[] DEBUG no time\n');
  });

  it('should format file output through the file destination stream', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    const fakeFs: {
      existsSync: ReturnType<typeof vi.fn>;
      mkdirSync: ReturnType<typeof vi.fn>;
    } = {
      existsSync: vi.fn((): boolean => true),
      mkdirSync: vi.fn()
    };
    setGetBuiltinModule(
      vi.fn((id: string): unknown => {
        if (id === 'node:fs') {
          return fakeFs;
        }
        if (id === 'node:os') {
          return { homedir: (): string => '/home/tester' };
        }
        return path;
      })
    );

    await import('../src/utils/loggerUtils');

    const multistreamArgs: unknown =
      pinoMocks.pinoFn.multistream.mock.calls[0]?.[0];
    const streams: Array<{ stream: { write: (line: string) => void } }> =
      multistreamArgs as Array<{ stream: { write: (line: string) => void } }>;
    const fileStream = streams[1]?.stream;
    expect(fileStream).toBeDefined();
    const destinationStream: { write: ReturnType<typeof vi.fn> } = pinoMocks
      .pinoFn.destination.mock.results[0]?.value as {
      write: ReturnType<typeof vi.fn>;
    };

    fileStream?.write(
      '{"level":30,"time":1700000000000,"name":"mcbbsmis-panel","msg":"hello"}\n'
    );
    expect(destinationStream.write).toHaveBeenCalledTimes(1);
    const writtenLine: string = destinationStream.write.mock.calls[0]?.[0];
    expect(writtenLine).toMatch(
      /^\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\] INFO \[mcbbsmis-panel\] hello\n$/
    );
    expect(writtenLine).not.toContain('\u001b');
    expect(writtenLine).not.toContain('{"level"');

    destinationStream.write.mockClear();
    fileStream?.write('\n');
    expect(destinationStream.write).not.toHaveBeenCalled();

    fileStream?.write('not-json-line\n');
    expect(destinationStream.write).toHaveBeenCalledWith('not-json-line\n');
  });
});
