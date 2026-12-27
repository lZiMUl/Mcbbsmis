import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const instances: Array<{
    socket: unknown;
    sendMessage: ReturnType<typeof vi.fn>;
    parseEventResult: ReturnType<typeof vi.fn>;
  }> = [];

  class MockMinecraftService {
    public readonly sendMessage = vi.fn();
    public readonly parseEventResult = vi.fn();

    public constructor(public readonly socket: unknown) {
      instances.push(this);
    }
  }

  return {
    instances,
    MockMinecraftService,
    translate: vi.fn((key: string): string => `translate:${key}`),
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn()
  };
});

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    info: mocks.info,
    error: mocks.error,
    warn: mocks.warn,
    debug: mocks.debug
  }
}));

vi.mock('../src/service/minecraftService', () => ({
  default: mocks.MockMinecraftService
}));

import { attachMinecraftConnection } from '../src/service/websocket/minecraftConnection';

interface IMessageData {
  toString(): string;
}

function createSocket(): {
  addListener: ReturnType<typeof vi.fn>;
  listeners: Map<string, (data: IMessageData) => void>;
} {
  const listeners = new Map<string, (data: IMessageData) => void>();
  const addListener = vi.fn(
    (event: string, listener: (data: IMessageData) => void): void => {
      listeners.set(event, listener);
    }
  );

  return { addListener, listeners };
}

describe('attachMinecraftConnection', (): void => {
  beforeEach((): void => {
    mocks.instances.length = 0;
    mocks.info.mockClear();
    mocks.error.mockClear();
    mocks.warn.mockClear();
  });

  it('creates a minecraft service, stores it and announces status', (): void => {
    const socket = createSocket();
    let current: unknown;
    const getMinecraft = (): unknown => current;
    const setMinecraft = vi.fn((minecraft: unknown): void => {
      current = minecraft;
    });

    attachMinecraftConnection(
      socket as never,
      {} as never,
      getMinecraft as never,
      setMinecraft as never
    );

    expect(mocks.info.mock.calls).toEqual([
      ['translate:#19'],
      ['translate:#22']
    ]);
    expect(mocks.instances).toHaveLength(1);
    const instance = mocks.instances[0];
    expect(instance.socket).toBe(socket);
    expect(setMinecraft).toHaveBeenCalledWith(instance);
    expect(instance.sendMessage).toHaveBeenCalledWith(
      '§9Status §atranslate:#22'
    );
    expect(socket.addListener).toHaveBeenCalledWith(
      'message',
      expect.any(Function)
    );
    expect(socket.listeners.has('message')).toBe(true);
  });

  it('forwards raw socket data to the current minecraft service', (): void => {
    const socket = createSocket();
    let current: unknown;
    const getMinecraft = (): unknown => current;
    const setMinecraft = (minecraft: unknown): void => {
      current = minecraft;
    };
    const bili = { send: vi.fn() };

    attachMinecraftConnection(
      socket as never,
      bili as never,
      getMinecraft as never,
      setMinecraft as never
    );

    const instance = mocks.instances[0];
    const message = socket.listeners.get('message');
    message?.({ toString: (): string => '{"body":{}}' });

    expect(instance.parseEventResult).toHaveBeenCalledWith('{"body":{}}', bili);
  });

  it('tolerates a missing minecraft service when a message arrives', (): void => {
    const socket = createSocket();
    const getMinecraft = (): unknown => void 0;
    const setMinecraft = vi.fn();

    attachMinecraftConnection(
      socket as never,
      {} as never,
      getMinecraft as never,
      setMinecraft as never
    );

    const message = socket.listeners.get('message');

    expect((): void => {
      message?.({ toString: (): string => 'raw' });
    }).not.toThrow();
    expect(mocks.instances[0].parseEventResult).not.toHaveBeenCalled();
  });

  it('logs and ignores exceptions thrown while processing a socket message', (): void => {
    const socket = createSocket();
    let current: unknown;
    const getMinecraft = (): unknown => current;
    const setMinecraft = (minecraft: unknown): void => {
      current = minecraft;
    };
    attachMinecraftConnection(
      socket as never,
      {} as never,
      getMinecraft as never,
      setMinecraft as never
    );

    mocks.instances[0].parseEventResult.mockImplementation((): void => {
      throw new Error('boom');
    });

    expect((): void => {
      socket.listeners.get('message')?.({ toString: (): string => 'raw' });
    }).not.toThrow();
    expect(mocks.warn).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Failed to handle inbound Minecraft message'
    );
  });

  it('logs socket error events without crashing the process', (): void => {
    const socket = createSocket();
    attachMinecraftConnection(
      socket as never,
      {} as never,
      (): unknown => void 0,
      vi.fn() as never
    );

    expect(socket.listeners.has('error')).toBe(true);
    const error = new Error('socket failure');
    expect((): void => {
      socket.listeners.get('error')?.(error as never);
    }).not.toThrow();
    expect(mocks.error).toHaveBeenCalledWith(
      { err: error },
      'Minecraft socket error'
    );
  });
});
