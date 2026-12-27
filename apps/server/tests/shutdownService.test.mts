import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string => {
        const translations: Record<string, string> = {
          '#143': 'Logger flush failed: %s',
          '#144':
            "Shutdown already in progress; ignoring step registration '%s'",
          '#145':
            'Shutdown already in progress; ignoring duplicate request (%s)',
          '#146': 'Shutdown initiated (%s)',
          '#147': 'Shutdown complete (exit code %s)',
          '#148': 'Shutdown timed out after %sms; forcing exit',
          '#149': "Shutdown step '%s' failed: %s",
          '#150': 'Logger close failed: %s'
        };
        return translations[key] ?? key;
      }
    }
  }
}));

import type { IShutdownLogger } from '../src/interfaces/IShutdownLogger';
import ShutdownService from '../src/service/shutdownService';

interface IRecordedLogger {
  logger: IShutdownLogger;
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
  flush: ReturnType<typeof vi.fn>;
}

function createLogger(events: string[] = []): IRecordedLogger {
  const info = vi.fn();
  const warn = vi.fn();
  const error = vi.fn();
  const flush = vi.fn((callback?: (error?: Error) => void): void => {
    events.push('flush');
    if (callback) {
      callback();
    }
  });
  return {
    logger: { info, warn, error, flush },
    info,
    warn,
    error,
    flush
  };
}

function createDeferred(): {
  promise: Promise<void>;
  resolve: () => void;
} {
  let resolveGate: () => void = (): void => void 0;
  const promise: Promise<void> = new Promise<void>(
    (resolve: () => void): void => {
      resolveGate = resolve;
    }
  );
  return {
    promise,
    resolve: (): void => {
      resolveGate();
    }
  };
}

describe('ShutdownService', (): void => {
  it('runs registered steps in order, then flushes and closes the logger before exiting', async (): Promise<void> => {
    const events: string[] = [];
    const recorded: IRecordedLogger = createLogger(events);
    const exit = vi.fn((code: number): void => {
      events.push(`exit:${code}`);
    });
    const service: ShutdownService = new ShutdownService({
      logger: recorded.logger,
      exit,
      closeLogger: (): void => {
        events.push('close');
      }
    });

    service.register({
      name: 'first',
      run: async (): Promise<void> => {
        events.push('first:start');
        await Promise.resolve();
        events.push('first:end');
      }
    });
    service.register({
      name: 'second',
      run: (): void => {
        events.push('second');
      }
    });

    await service.shutdown('test-signal', 0);

    expect(events).toEqual([
      'first:start',
      'first:end',
      'second',
      'flush',
      'close',
      'exit:0'
    ]);
    expect(recorded.info).toHaveBeenCalledWith(
      'Shutdown initiated (test-signal)'
    );
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('is idempotent when shutdown is requested more than once', async (): Promise<void> => {
    const recorded: IRecordedLogger = createLogger();
    const exit = vi.fn();
    const deferred = createDeferred();
    const run = vi.fn(async (): Promise<void> => {
      await deferred.promise;
    });
    const service: ShutdownService = new ShutdownService({
      logger: recorded.logger,
      exit
    });
    service.register({ name: 'slow', run });

    const first: Promise<void> = service.shutdown('first', 0);
    const second: Promise<void> = service.shutdown('second', 3);
    service.register({ name: 'late', run: vi.fn() });

    expect(second).toBe(first);
    deferred.resolve();
    await first;
    await second;

    expect(run).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
    expect(recorded.warn).toHaveBeenCalledWith(
      'Shutdown already in progress; ignoring duplicate request (second)'
    );
    expect(recorded.warn).toHaveBeenCalledWith(
      "Shutdown already in progress; ignoring step registration 'late'"
    );
  });

  it('logs a failing step and continues with the remaining steps', async (): Promise<void> => {
    const recorded: IRecordedLogger = createLogger();
    const exit = vi.fn();
    const secondStep = vi.fn();
    const service: ShutdownService = new ShutdownService({
      logger: recorded.logger,
      exit
    });
    service.register({
      name: 'failing',
      run: async (): Promise<void> => {
        throw new Error('boom');
      }
    });
    service.register({
      name: 'after',
      run: secondStep
    });

    await service.shutdown('failure-test', 0);

    expect(secondStep).toHaveBeenCalledTimes(1);
    expect(recorded.error).toHaveBeenCalledWith(
      "Shutdown step 'failing' failed: boom"
    );
    expect(recorded.flush).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('times out a hung step, logs it, and still flushes the logger and exits', async (): Promise<void> => {
    const events: string[] = [];
    const recorded: IRecordedLogger = createLogger(events);
    const exit = vi.fn((code: number): void => {
      events.push(`exit:${code}`);
    });
    const closeLogger = vi.fn((): void => {
      events.push('close');
    });
    const service: ShutdownService = new ShutdownService({
      logger: recorded.logger,
      exit,
      closeLogger,
      timeoutMs: 20
    });
    service.register({
      name: 'hung',
      run: (): Promise<void> => new Promise<void>(() => {})
    });
    service.register({
      name: 'never-reached',
      run: vi.fn()
    });

    await service.shutdown('hung-test', 1);

    expect(recorded.error).toHaveBeenCalledWith(
      'Shutdown timed out after 20ms; forcing exit'
    );
    expect(events).toEqual(['flush', 'close', 'exit:1']);
    expect(exit).toHaveBeenCalledWith(1);
  });
});
