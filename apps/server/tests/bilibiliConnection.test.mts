import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeepLiveWS } from 'tiny-bilibili-ws';
import {
  BILIBILI_CONNECT_TIMEOUT_MS,
  connectBilibiliWithRetry,
  formatBilibiliError
} from '../src/service/websocket/bilibiliConnection';

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string =>
        key === '#163' ? 'Bilibili client %s: %s' : key
    }
  }
}));

type Listener = (...args: unknown[]) => void;

interface IClientStub {
  readonly on: ReturnType<typeof vi.fn>;
  readonly close: ReturnType<typeof vi.fn>;
  readonly runWhenConnected: ReturnType<typeof vi.fn>;
  readonly emit: (event: string, payload?: unknown) => void;
  readonly listeners: Map<string, Listener[]>;
}

function createClient(runWhenConnected: ReturnType<typeof vi.fn>): IClientStub {
  const listeners = new Map<string, Listener[]>();
  const on = vi.fn((event: string, listener: Listener): void => {
    const bucket = listeners.get(event) ?? [];
    bucket.push(listener);
    listeners.set(event, bucket);
  });
  const close = vi.fn();

  function emit(event: string, payload?: unknown): void {
    for (const listener of listeners.get(event) ?? []) {
      listener(payload);
    }
  }

  return { on, close, runWhenConnected, emit, listeners };
}

describe('connectBilibiliWithRetry', (): void => {
  beforeEach((): void => {
    vi.useFakeTimers();
  });

  it('registers error and close listeners before waiting for connection', (): void => {
    const client = createClient(
      vi.fn((): Promise<void> => new Promise<void>(() => {}))
    );
    const onClientEvent = vi.fn();
    const handle = connectBilibiliWithRetry(
      (): KeepLiveWS => client as unknown as KeepLiveWS,
      { onClientEvent }
    );

    expect(client.on.mock.calls.map(([event]) => event)).toEqual([
      'error',
      'close'
    ]);
    expect(client.runWhenConnected).toHaveBeenCalledTimes(1);

    client.emit('error', new Error('socket boom'));
    client.emit('close', { code: 1006 });

    expect(onClientEvent.mock.calls).toEqual([
      ['Bilibili client error: socket boom'],
      ['Bilibili client close: {"code":1006}']
    ]);

    handle.stop();
    vi.useRealTimers();
  });

  it('times out the initial connection wait, closes the failed client, and succeeds on a later attempt', async (): Promise<void> => {
    const pending = vi.fn((): Promise<void> => new Promise<void>(() => {}));
    const first = createClient(pending);
    const second = createClient(vi.fn((): Promise<void> => Promise.resolve()));
    const clients = [first, second];
    const onTimeout = vi.fn();
    const onAttemptError = vi.fn();
    const onRetry = vi.fn();

    const handle = connectBilibiliWithRetry(
      (): KeepLiveWS => clients.shift() as unknown as KeepLiveWS,
      { onTimeout, onAttemptError, onRetry }
    );

    await vi.advanceTimersByTimeAsync(BILIBILI_CONNECT_TIMEOUT_MS);

    expect(first.close).toHaveBeenCalledTimes(1);
    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(onAttemptError).not.toHaveBeenCalled();
    expect(onRetry).toHaveBeenCalledWith(1000, 1);
    expect(clients).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(1000);

    await expect(handle.connected).resolves.toBe(second);
    expect(second.close).not.toHaveBeenCalled();
    expect(onRetry).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('retries with capped exponential backoff on rejected connect promises without unhandled rejections', async (): Promise<void> => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    const rejected = [1, 2, 3, 4].map((attempt: number): IClientStub =>
      createClient(
        vi.fn((): Promise<void> =>
          Promise.reject(new Error(`connect failed ${attempt}`))
        )
      )
    );
    const succeeded = createClient(
      vi.fn((): Promise<void> => Promise.resolve())
    );
    const clients = [...rejected, succeeded];
    const onAttemptError = vi.fn();
    const onRetry = vi.fn();

    const handle = connectBilibiliWithRetry(
      (): KeepLiveWS => clients.shift() as unknown as KeepLiveWS,
      {
        connectTimeoutMs: 5000,
        retryInitialDelayMs: 1000,
        retryMaxDelayMs: 2000,
        onAttemptError,
        onRetry
      }
    );

    for (const delay of [1000, 2000, 2000, 2000]) {
      await vi.advanceTimersByTimeAsync(delay);
    }

    await expect(handle.connected).resolves.toBe(succeeded);
    expect(
      onAttemptError.mock.calls.map(([error]) => (error as Error).message)
    ).toEqual([
      'connect failed 1',
      'connect failed 2',
      'connect failed 3',
      'connect failed 4'
    ]);
    expect(onRetry.mock.calls.map(([delay]) => delay)).toEqual([
      1000, 2000, 2000, 2000
    ]);
    expect(unhandled).not.toHaveBeenCalled();

    process.off('unhandledRejection', unhandled);
    vi.useRealTimers();
  });

  it('stops retrying and closes the active client when stopped', async (): Promise<void> => {
    const first = createClient(
      vi.fn((): Promise<void> => new Promise<void>(() => {}))
    );
    const second = createClient(
      vi.fn((): Promise<void> => new Promise<void>(() => {}))
    );
    const clients = [first, second];
    const onRetry = vi.fn();

    const handle = connectBilibiliWithRetry(
      (): KeepLiveWS => clients.shift() as unknown as KeepLiveWS,
      { onRetry }
    );

    await vi.advanceTimersByTimeAsync(BILIBILI_CONNECT_TIMEOUT_MS);
    expect(first.close).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(second.runWhenConnected).toHaveBeenCalledTimes(1);

    handle.stop();
    expect(second.close).toHaveBeenCalledTimes(1);
    await expect(handle.connected).rejects.toThrow(
      'Bilibili connection stopped'
    );

    await vi.advanceTimersByTimeAsync(60000);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(clients).toHaveLength(0);

    vi.useRealTimers();
  });

  it('fails the attempt when the client emits an error before connecting and retries', async (): Promise<void> => {
    const first = createClient(
      vi.fn((): Promise<void> => new Promise<void>(() => {}))
    );
    const second = createClient(vi.fn((): Promise<void> => Promise.resolve()));
    const clients = [first, second];
    const onClientEvent = vi.fn();
    const handle = connectBilibiliWithRetry(
      (): KeepLiveWS => clients.shift() as unknown as KeepLiveWS,
      { onClientEvent }
    );

    first.emit('error', new Error('fatal socket error'));

    expect(first.close).toHaveBeenCalledTimes(1);
    expect(onClientEvent).toHaveBeenCalledWith(
      'Bilibili client error: fatal socket error'
    );

    await vi.advanceTimersByTimeAsync(1000);
    await expect(handle.connected).resolves.toBe(second);
    expect(first.runWhenConnected).toHaveBeenCalledTimes(1);
    expect(second.close).not.toHaveBeenCalled();
  });

  it('formats meaningful details for error payloads', (): void => {
    expect(formatBilibiliError('error', new Error('boom'))).toBe(
      'Bilibili client error: boom'
    );
    expect(formatBilibiliError('close', { code: 1006, reason: 'lost' })).toBe(
      'Bilibili client close: {"code":1006,"reason":"lost"}'
    );
    expect(formatBilibiliError('wsClientError', 'plain')).toBe(
      'Bilibili client wsClientError: plain'
    );
  });
});
