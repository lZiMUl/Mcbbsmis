import type { KeepLiveWS } from 'tiny-bilibili-ws';

import Config from '../../config';
import { formatMessage } from '../../utils/formatMessage';

export const BILIBILI_CONNECT_TIMEOUT_MS: number = 10_000;
export const BILIBILI_RETRY_INITIAL_DELAY_MS: number = 1_000;
export const BILIBILI_RETRY_MAX_DELAY_MS: number = 30_000;

export interface IBilibiliConnectOptions {
  readonly connectTimeoutMs?: number;
  readonly retryInitialDelayMs?: number;
  readonly retryMaxDelayMs?: number;
  readonly onTimeout?: () => void;
  readonly onAttemptError?: (error: unknown, attempt: number) => void;
  readonly onClientEvent?: (message: string) => void;
  readonly onRetry?: (delayMs: number, attempt: number) => void;
}

export interface IBilibiliConnectHandle {
  readonly connected: Promise<KeepLiveWS>;
  readonly stop: () => void;
}

type TimerHandle = ReturnType<typeof setTimeout>;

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

export function formatBilibiliError(event: string, error: unknown): string {
  return formatMessage(Config.LANGUAGE.translate('#163'), [
    event,
    describeError(error)
  ]);
}

function computeRetryDelayMs(
  attempt: number,
  initialDelayMs: number,
  maxDelayMs: number
): number {
  return Math.min(initialDelayMs * 2 ** Math.max(attempt - 1, 0), maxDelayMs);
}

export function connectBilibiliWithRetry(
  createClient: () => KeepLiveWS,
  options: IBilibiliConnectOptions = {}
): IBilibiliConnectHandle {
  const connectTimeoutMs: number =
    options.connectTimeoutMs ?? BILIBILI_CONNECT_TIMEOUT_MS;
  const retryInitialDelayMs: number =
    options.retryInitialDelayMs ?? BILIBILI_RETRY_INITIAL_DELAY_MS;
  const retryMaxDelayMs: number =
    options.retryMaxDelayMs ?? BILIBILI_RETRY_MAX_DELAY_MS;

  let stopped: boolean = false;
  let attempt: number = 0;
  let retryTimer: TimerHandle | undefined;
  let attemptTimeout: TimerHandle | undefined;
  let pendingClient: KeepLiveWS | undefined;
  let connectedClient: KeepLiveWS | undefined;
  let finish: ((client: KeepLiveWS) => void) | undefined;
  let fail: ((error: Error) => void) | undefined;

  const connected: Promise<KeepLiveWS> = new Promise<KeepLiveWS>(
    (
      resolve: (value: KeepLiveWS | PromiseLike<KeepLiveWS>) => void,
      reject: (reason?: unknown) => void
    ): void => {
      finish = resolve;
      fail = reject;
    }
  );
  void connected.catch((): void => {
    // Consumed here so an unawaited handle never raises an unhandledRejection.
  });

  function closeClient(client: KeepLiveWS): void {
    try {
      client.close();
    } catch (error: unknown) {
      options.onClientEvent?.(formatBilibiliError('close failed', error));
    }
  }

  function stop(): void {
    if (stopped) {
      return;
    }
    stopped = true;
    if (retryTimer !== void 0) {
      clearTimeout(retryTimer);
      retryTimer = void 0;
    }
    if (attemptTimeout !== void 0) {
      clearTimeout(attemptTimeout);
      attemptTimeout = void 0;
    }
    if (pendingClient) {
      closeClient(pendingClient);
      pendingClient = void 0;
    }
    if (connectedClient) {
      closeClient(connectedClient);
      connectedClient = void 0;
    }
    fail?.(new Error('Bilibili connection stopped'));
  }

  function scheduleRetry(runAttempt: () => void): void {
    if (stopped) {
      return;
    }
    const delayMs: number = computeRetryDelayMs(
      attempt,
      retryInitialDelayMs,
      retryMaxDelayMs
    );
    options.onRetry?.(delayMs, attempt);
    retryTimer = setTimeout((): void => {
      retryTimer = void 0;
      runAttempt();
    }, delayMs);
  }

  function attemptConnection(): void {
    if (stopped) {
      return;
    }

    attempt += 1;
    let client: KeepLiveWS;
    try {
      client = createClient();
    } catch (error: unknown) {
      options.onAttemptError?.(error, attempt);
      scheduleRetry(attemptConnection);
      return;
    }

    pendingClient = client;
    let settled: boolean = false;

    function cleanup(): void {
      if (attemptTimeout !== void 0) {
        clearTimeout(attemptTimeout);
        attemptTimeout = void 0;
      }
      if (pendingClient === client) {
        pendingClient = void 0;
      }
    }

    function failAttempt(reason: unknown, isTimeout: boolean): void {
      if (settled || stopped) {
        return;
      }
      settled = true;
      cleanup();
      if (isTimeout) {
        options.onTimeout?.();
      } else {
        options.onAttemptError?.(reason, attempt);
      }
      closeClient(client);
      scheduleRetry(attemptConnection);
    }

    client.on('error', (error: unknown): void => {
      options.onClientEvent?.(formatBilibiliError('error', error));
      if (!settled) {
        failAttempt(error, false);
      }
    });
    client.on('close', (event: unknown): void => {
      options.onClientEvent?.(formatBilibiliError('close', event));
      if (!settled) {
        failAttempt(event, false);
      }
    });

    attemptTimeout = setTimeout((): void => {
      failAttempt(
        new Error(`Bilibili connection timed out after ${connectTimeoutMs}ms`),
        true
      );
    }, connectTimeoutMs);

    void client.runWhenConnected().then(
      (): void => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        if (stopped) {
          closeClient(client);
          return;
        }
        connectedClient = client;
        finish?.(client);
      },
      (error: unknown): void => {
        failAttempt(error, false);
      }
    );
  }

  attemptConnection();

  return { connected, stop };
}
