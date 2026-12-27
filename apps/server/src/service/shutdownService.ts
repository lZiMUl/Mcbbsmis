import type { IShutdownLogger } from '../interfaces/IShutdownLogger';
import type { IShutdownOptions } from '../interfaces/IShutdownOptions';
import type { IShutdownStep } from '../interfaces/IShutdownStep';
import Config from '../config';
import { formatMessage } from '../utils/formatMessage';
import { LOGGER, closeLogger } from '../utils/logger';

const DEFAULT_SHUTDOWN_TIMEOUT_MS: number = 10_000;
const LOGGER_FLUSH_TIMEOUT_MS: number = 1_000;

function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message || error.name;
  }
  if (typeof error === 'string' && error.length > 0) {
    return error;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function flushLogger(logger: IShutdownLogger): Promise<void> {
  return new Promise<void>((resolve: () => void): void => {
    let settled: boolean = false;
    let timer: NodeJS.Timeout | undefined = void 0;
    function finish(): void {
      if (settled) {
        return;
      }
      settled = true;
      if (timer !== void 0) {
        clearTimeout(timer);
        timer = void 0;
      }
      resolve();
    }
    timer = setTimeout((): void => {
      finish();
    }, LOGGER_FLUSH_TIMEOUT_MS);
    timer.unref();
    try {
      logger.flush((): void => {
        finish();
      });
    } catch (error: unknown) {
      logger.error(
        formatMessage(Config.LANGUAGE.translate('#143'), [describeError(error)])
      );
      finish();
    }
  });
}

class ShutdownService {
  private static INSTANCE: ShutdownService | undefined;

  private readonly steps: IShutdownStep[] = [];
  private readonly timeoutMs: number;
  private readonly logger: IShutdownLogger;
  private readonly exit: (code: number) => void;
  private readonly closeLoggerCallback: (() => void) | undefined;
  private shutdownPromise: Promise<void> | undefined = void 0;

  public constructor(options: IShutdownOptions) {
    this.timeoutMs = options.timeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS;
    this.logger = options.logger;
    this.exit = options.exit;
    this.closeLoggerCallback = options.closeLogger;
  }

  public static getInstance(): ShutdownService {
    const existing: ShutdownService | undefined = ShutdownService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: ShutdownService = new ShutdownService({
      logger: LOGGER,
      closeLogger: closeLogger,
      exit: (code: number): void => {
        process.exit(code);
      }
    });
    ShutdownService.INSTANCE = created;
    return created;
  }

  public register(step: IShutdownStep): void {
    if (this.shutdownPromise !== void 0) {
      this.logger.warn(
        formatMessage(Config.LANGUAGE.translate('#144'), [step.name])
      );
      return;
    }
    this.steps.push(step);
  }

  public shutdown(
    reason: string = 'manual',
    exitCode: number = 0
  ): Promise<void> {
    if (this.shutdownPromise !== void 0) {
      this.logger.warn(
        formatMessage(Config.LANGUAGE.translate('#145'), [reason])
      );
      return this.shutdownPromise;
    }
    this.shutdownPromise = this.runShutdown(reason, exitCode);
    return this.shutdownPromise;
  }

  private async runShutdown(reason: string, exitCode: number): Promise<void> {
    this.logger.info(
      formatMessage(Config.LANGUAGE.translate('#146'), [reason])
    );
    await this.runStepsWithTimeout();
    this.logger.info(
      formatMessage(Config.LANGUAGE.translate('#147'), [exitCode])
    );
    await flushLogger(this.logger);
    this.closeLoggerSafely();
    this.exit(exitCode);
  }

  private async runStepsWithTimeout(): Promise<void> {
    let timeoutHandle: NodeJS.Timeout | undefined = void 0;
    const timeoutPromise: Promise<void> = new Promise<void>(
      (resolve: () => void): void => {
        timeoutHandle = setTimeout((): void => {
          this.logger.error(
            formatMessage(Config.LANGUAGE.translate('#148'), [this.timeoutMs])
          );
          resolve();
        }, this.timeoutMs);
        timeoutHandle.unref();
      }
    );
    await Promise.race([this.runSteps(), timeoutPromise]);
    if (timeoutHandle !== void 0) {
      clearTimeout(timeoutHandle);
    }
  }

  private async runSteps(): Promise<void> {
    for (const step of this.steps) {
      try {
        await step.run();
      } catch (error: unknown) {
        this.logger.error(
          formatMessage(Config.LANGUAGE.translate('#149'), [
            step.name,
            describeError(error)
          ])
        );
      }
    }
  }

  private closeLoggerSafely(): void {
    const close: (() => void) | undefined = this.closeLoggerCallback;
    if (close === void 0) {
      return;
    }
    try {
      close();
    } catch (error: unknown) {
      this.logger.error(
        formatMessage(Config.LANGUAGE.translate('#150'), [describeError(error)])
      );
    }
  }
}

export default ShutdownService;
