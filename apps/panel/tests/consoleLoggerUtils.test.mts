import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach((): void => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.restoreAllMocks();
});

describe('ConsoleLoggerUtils', (): void => {
  it('should stay silent under the Vitest environment', async (): Promise<void> => {
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation((): void => {});
    const loggerModule: typeof import('../src/utils/consoleLoggerUtils') =
      await import('../src/utils/consoleLoggerUtils');

    loggerModule.LOGGER.error({ err: 'failure' }, 'failed');

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('should forward calls to the matching console method outside tests', async (): Promise<void> => {
    vi.stubEnv('VITEST', '');
    vi.resetModules();
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation((): void => {});
    const infoSpy = vi
      .spyOn(console, 'info')
      .mockImplementation((): void => {});
    const warnSpy = vi
      .spyOn(console, 'warn')
      .mockImplementation((): void => {});
    const debugSpy = vi
      .spyOn(console, 'debug')
      .mockImplementation((): void => {});
    const loggerModule: typeof import('../src/utils/consoleLoggerUtils') =
      await import('../src/utils/consoleLoggerUtils');
    const detail: { err: string } = { err: 'failure' };

    loggerModule.LOGGER.error(detail, 'error message');
    loggerModule.LOGGER.info(detail, 'info message');
    loggerModule.LOGGER.warn(detail, 'warn message');
    loggerModule.LOGGER.debug(detail, 'debug message');

    expect(errorSpy).toHaveBeenCalledWith(detail, 'error message');
    expect(infoSpy).toHaveBeenCalledWith(detail, 'info message');
    expect(warnSpy).toHaveBeenCalledWith(detail, 'warn message');
    expect(debugSpy).toHaveBeenCalledWith(detail, 'debug message');
  });
});
