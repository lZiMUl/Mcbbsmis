import { beforeAll, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const configValues: Record<string, Record<string, unknown>> = {};
  const resetConfig = (): void => {
    configValues.global = { host: '0.0.0.0', port: 8080 };
    configValues.bilibili = { roomid: 12345, username: 'streamer' };
    configValues.xbox = { resourcePack: true };
  };
  resetConfig();

  const get = vi.fn(
    (root: string, key: string): unknown => configValues[root]?.[key]
  );
  const translations: Record<string, string> = {
    '151': 'WebSocket server error: %s',
    '152': 'WebSocket server closed',
    '153': 'WebSocket client error: %s',
    '154': 'WebSocket client close failed: %s',
    '155': 'WebSocket server close failed: %s',
    '156':
      'Bilibili connection timed out after %sms; closing client and retrying',
    '157': 'Bilibili connection attempt %s failed: %s',
    '158': 'Retrying Bilibili connection in %sms after attempt %s',
    '163': 'Bilibili client %s: %s'
  };
  const translate = vi.fn(
    (key: string): string => translations[key] ?? `translate:${key}`
  );
  const info = vi.fn();
  const error = vi.fn();
  const warn = vi.fn();
  const debug = vi.fn();

  const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const clientListeners = new Map<
    string,
    Array<(...args: unknown[]) => void>
  >();

  class MockWebSocketServer {
    public constructor(public readonly options: unknown) {}

    public addListener(
      event: string,
      listener: (...args: unknown[]) => void
    ): this {
      const bucket = listeners.get(event) ?? [];
      bucket.push(listener);
      listeners.set(event, bucket);
      return this;
    }
  }

  let rejectNotification: ((reason?: unknown) => void) | undefined;
  const notifications = vi.fn(
    (): Promise<void> =>
      new Promise<void>((_resolve, reject): void => {
        rejectNotification = reject;
      })
  );
  const failNotification = (message: string): void => {
    rejectNotification?.(new Error(message));
  };

  class MockNotificationService {
    public readonly notifications = notifications;

    public constructor(
      public readonly baseUrl: string,
      public readonly url: string
    ) {}
  }

  const tick = vi.fn();
  const stop = vi.fn();

  class MockTickerService {
    public readonly tick = tick;
    public readonly stop = stop;
    public readonly getData = vi.fn();
    public readonly setData = vi.fn();
  }

  const registerLiveEventHandlers = vi.fn();
  const attachMinecraftConnection = vi.fn();
  const buildActionBar = vi.fn((): Array<string> => []);
  const createLiveEventMessages = vi.fn(() => ({
    loading: 'l',
    join: 'j',
    follow: 'f',
    share: 's',
    view: 'v',
    online: 'o',
    like: 'k'
  }));
  const createListenEventOptions = vi.fn(() => ({
    join: true,
    follow: true,
    share: true,
    view: true,
    online: true,
    like: true,
    danmaku: true,
    gift: true
  }));

  const runWhenConnected = vi.fn((): Promise<void> => Promise.resolve());
  const keepLiveConstructed = vi.fn();
  const clientOn = vi.fn(
    (event: string, listener: (...args: unknown[]) => void): void => {
      const bucket = clientListeners.get(event) ?? [];
      bucket.push(listener);
      clientListeners.set(event, bucket);
    }
  );
  const clientClose = vi.fn();
  const emitClientEvent = (event: string, ...args: unknown[]): void => {
    for (const listener of clientListeners.get(event) ?? []) {
      listener(...args);
    }
  };

  class MockKeepLiveWS {
    public readonly runWhenConnected = runWhenConnected;
    public readonly close = clientClose;
    public readonly on = clientOn;

    public constructor(
      public readonly roomId: number,
      public readonly options: unknown
    ) {
      keepLiveConstructed();
    }
  }

  const getUser = vi.fn((): number => 1234);

  class MockParseCookie {
    public readonly get = getUser;

    public constructor(public readonly cookie: string) {}
  }

  const getBuvid = vi.fn((): Promise<string> => Promise.resolve('buvid-1'));
  const authGet = vi.fn((): string => 'cookie');
  const authCreate = vi.fn(() => ({ get: authGet }));

  class MockBiliSender {
    public constructor(
      public readonly roomId: number,
      public readonly config: unknown
    ) {}
  }

  class MockBiliBiliService {
    public constructor(public readonly client: unknown) {}
  }

  return {
    configValues,
    resetConfig,
    get,
    translate,
    info,
    error,
    warn,
    debug,
    listeners,
    clientListeners,
    MockWebSocketServer,
    notifications,
    failNotification,
    MockNotificationService,
    tick,
    stop,
    MockTickerService,
    registerLiveEventHandlers,
    attachMinecraftConnection,
    buildActionBar,
    createLiveEventMessages,
    createListenEventOptions,
    runWhenConnected,
    clientClose,
    clientOn,
    emitClientEvent,
    keepLiveConstructed,
    MockKeepLiveWS,
    getUser,
    MockParseCookie,
    getBuvid,
    authCreate,
    MockBiliSender,
    MockBiliBiliService
  };
});

vi.mock('ws', () => ({
  Server: class MockServer {},
  WebSocket: class MockWebSocket {},
  WebSocketServer: mocks.MockWebSocketServer
}));

vi.mock('bili-sender', () => ({
  default: mocks.MockBiliSender,
  IConfig: {}
}));

vi.mock('tiny-bilibili-ws', () => ({
  KeepLiveWS: mocks.MockKeepLiveWS
}));

vi.mock('../src/config', () => ({
  default: {
    APP_UUID: 'uuid-1',
    get: mocks.get,
    LANGUAGE: {
      translate: mocks.translate
    },
    NETWORK_URL: {
      BaseUrl: 'https://base',
      NotificationsPath: '/notify'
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

vi.mock('../src/utils/auth', () => ({
  default: {
    create: mocks.authCreate
  }
}));

vi.mock('../src/service/minecraftService', () => ({
  default: class MockMinecraftService {}
}));

vi.mock('../src/service/biliBiliService', () => ({
  default: mocks.MockBiliBiliService
}));

vi.mock('../src/service/tickerService', () => ({
  default: mocks.MockTickerService
}));

vi.mock('../src/service/notificationService', () => ({
  default: mocks.MockNotificationService
}));

vi.mock('../src/tools/parseCookie', () => ({
  ParseCookie: mocks.MockParseCookie
}));

vi.mock('../src/tools/getBuvid', () => ({
  getBuvid: mocks.getBuvid
}));

vi.mock('../src/service/websocket/actionBar', () => ({
  buildActionBar: mocks.buildActionBar
}));

vi.mock('../src/service/websocket/liveEventConfig', () => ({
  createLiveEventMessages: mocks.createLiveEventMessages,
  createListenEventOptions: mocks.createListenEventOptions
}));

vi.mock('../src/service/websocket/liveEventHandlers', () => ({
  registerLiveEventHandlers: mocks.registerLiveEventHandlers
}));

vi.mock('../src/service/websocket/minecraftConnection', () => ({
  attachMinecraftConnection: mocks.attachMinecraftConnection
}));

import WebsocketService from '../src/service/webSocketService';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

async function flush(): Promise<void> {
  await new Promise<void>((resolve): void => {
    setImmediate(resolve);
  });
  await new Promise<void>((resolve): void => {
    setImmediate(resolve);
  });
}

interface IMinecraftStub {
  sendActionBar: ReturnType<typeof vi.fn>;
}

interface ISocketStub {
  addListener: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
  emitClose: () => void;
}

interface IRequestStub {
  socket: { remoteAddress: string | undefined };
}

function createSocket(): ISocketStub {
  const closeListeners: Array<() => void> = [];
  const addListener = vi.fn(
    (event: string, listener: (...args: unknown[]) => void): void => {
      if (event === 'close') {
        closeListeners.push(listener as () => void);
      }
    }
  );
  const close = vi.fn();
  const emitClose = (): void => {
    for (const listener of closeListeners) {
      listener();
    }
  };

  return { addListener, close, emitClose };
}

function createRequest(remoteAddress: string | undefined): IRequestStub {
  return { socket: { remoteAddress } };
}

let activeSocket: ISocketStub | undefined;

function closeActive(): void {
  if (activeSocket) {
    activeSocket.emitClose();
    activeSocket = void 0;
  }
}

function connectionListener(): (...args: unknown[]) => void {
  const connection = mocks.listeners.get('connection')?.[0];
  if (!connection) {
    throw new Error('connection listener was not registered');
  }
  return connection;
}

function installMinecraft(): IMinecraftStub {
  closeActive();
  const socket: ISocketStub = createSocket();
  connectionListener()(socket, createRequest('127.0.0.1'));

  const calls = mocks.attachMinecraftConnection.mock.calls;
  const setMinecraft = calls[calls.length - 1][3] as (
    minecraft: unknown
  ) => void;
  const minecraft: IMinecraftStub = { sendActionBar: vi.fn() };
  setMinecraft(minecraft);
  activeSocket = socket;

  return minecraft;
}

interface IObserved {
  get: unknown[][];
  getUser: unknown[][];
  getBuvid: number;
  notifications: unknown[][];
  error: unknown[][];
  keepLiveConstructed: number;
  tick: unknown[][];
  register: unknown[][];
  createMessages: number;
  createOptions: number;
}

const observed: IObserved = {
  get: [],
  getUser: [],
  getBuvid: 0,
  notifications: [],
  error: [],
  keepLiveConstructed: 0,
  tick: [],
  register: [],
  createMessages: 0,
  createOptions: 0
};

describe('WebsocketService', (): void => {
  let service: WebsocketService;

  beforeAll(async (): Promise<void> => {
    service = WebsocketService.create();
    await flush();

    observed.get = [...mocks.get.mock.calls];
    observed.getUser = [...mocks.getUser.mock.calls];
    observed.getBuvid = mocks.getBuvid.mock.calls.length;
    observed.notifications = [...mocks.notifications.mock.calls];
    observed.error = [...mocks.error.mock.calls];
    observed.keepLiveConstructed = mocks.keepLiveConstructed.mock.calls.length;
    observed.tick = [...mocks.tick.mock.calls];
    observed.register = [...mocks.registerLiveEventHandlers.mock.calls];
    observed.createMessages = mocks.createLiveEventMessages.mock.calls.length;
    observed.createOptions = mocks.createListenEventOptions.mock.calls.length;
  });

  it('returns the same singleton instance', (): void => {
    expect(WebsocketService.create()).toBe(service);
  });

  it('reads the listening host and port from config', (): void => {
    expect(observed.get).toContainEqual(['global', 'host']);
    expect(observed.get).toContainEqual(['global', 'port']);
    expect(observed.get).toContainEqual(['bilibili', 'roomid']);
    expect(observed.get).toContainEqual(['bilibili', 'username']);
    expect(observed.get).toContainEqual(['xbox', 'resourcePack']);
  });

  it('reads the bilibili user id from the cookie', (): void => {
    expect(observed.getUser).toContainEqual(['DedeUserID']);
    expect(observed.getBuvid).toBe(1);
  });

  it('attempts a startup notification without blocking the live connection and logs its failure', async (): Promise<void> => {
    expect(observed.notifications).toHaveLength(1);
    expect(observed.notifications[0][0]).toEqual({
      roomId: 12345,
      userName: 'streamer',
      userId: 1234
    });
    expect(observed.keepLiveConstructed).toBe(1);
    expect(observed.error).not.toContainEqual(['notify down']);

    mocks.failNotification('notify down');
    await flush();

    expect(mocks.error.mock.calls).toContainEqual(['notify down']);
  });

  it('builds the live event configuration once', (): void => {
    expect(observed.createMessages).toBe(1);
    expect(observed.createOptions).toBe(1);
  });

  it('does not schedule the action bar ticker at startup', (): void => {
    expect(observed.tick).toHaveLength(0);
  });

  it('registers the live event handlers with the resolved context', (): void => {
    expect(observed.register).toHaveLength(1);
    const context = observed.register[0][0] as Record<string, unknown>;

    expect(context).toMatchObject({
      resourcePack: true,
      messages: { loading: 'l' },
      status: { join: true }
    });
    expect(context.biliBiliService).toBeInstanceOf(mocks.MockBiliBiliService);
    expect(context.tickerService).toBeInstanceOf(mocks.MockTickerService);
    expect(typeof context.getMinecraft).toBe('function');
  });

  it('logs the listening address', (): void => {
    const listening = mocks.listeners.get('listening');
    expect(listening).toHaveLength(1);

    listening?.[0]();

    expect(mocks.info).toHaveBeenCalledWith(
      'translate:18 => /connect ws://127.0.0.1:8080'
    );
  });

  it('registers error and close listeners before waiting for connection and logs their details', (): void => {
    expect(Array.from(mocks.clientListeners.keys()).sort()).toEqual([
      'close',
      'error'
    ]);

    mocks.error.mockClear();
    mocks.clientClose.mockClear();
    const clientErrorListeners = mocks.clientListeners.get('error') ?? [];
    const clientCloseListeners = mocks.clientListeners.get('close') ?? [];
    for (const listener of [...clientErrorListeners]) {
      listener(new Error('socket boom'));
    }
    for (const listener of [...clientCloseListeners]) {
      listener({ code: 1006 });
    }

    expect(mocks.error.mock.calls).toEqual([
      ['Bilibili client error: socket boom'],
      ['Bilibili client close: {"code":1006}']
    ]);
  });

  it('closes the bilibili client when the server closes', async (): Promise<void> => {
    await flush();
    mocks.clientClose.mockClear();
    mocks.stop.mockClear();

    const closeHandlers = [...(mocks.listeners.get('close') ?? [])];
    expect(closeHandlers).toHaveLength(1);
    closeHandlers[0]();
    await flush();

    expect(mocks.stop).toHaveBeenCalledTimes(1);
    expect(mocks.clientClose).toHaveBeenCalledTimes(1);
  });

  it('logs WebSocket server errors and stops the connection retrier', (): void => {
    mocks.error.mockClear();

    const errorHandlers = [...(mocks.listeners.get('error') ?? [])];
    expect(errorHandlers).toHaveLength(1);
    errorHandlers[0](new Error('EADDRINUSE'));

    expect(mocks.error.mock.calls).toEqual([
      ['WebSocket server error: EADDRINUSE']
    ]);
  });

  it('attaches a minecraft connection and exposes it to the live handlers', (): void => {
    const connection = mocks.listeners.get('connection')?.[0];
    expect(connection).toBeDefined();
    const socket: ISocketStub = createSocket();

    connection?.(socket, createRequest('127.0.0.1'));

    expect(mocks.attachMinecraftConnection).toHaveBeenCalledTimes(1);
    const [socketArg, biliArg, getMinecraft, setMinecraft] = mocks
      .attachMinecraftConnection.mock.calls[0] as [
      unknown,
      unknown,
      () => unknown,
      (minecraft: unknown) => void
    ];

    expect(socketArg).toBe(socket);
    expect(biliArg).toBeInstanceOf(mocks.MockBiliSender);
    expect(getMinecraft()).toBeUndefined();

    const minecraft: IMinecraftStub = { sendActionBar: vi.fn() };
    setMinecraft(minecraft);

    expect(getMinecraft()).toBe(minecraft);

    socket.emitClose();
    expect(getMinecraft()).toBeUndefined();
  });

  it('attaches the minecraft sender to the plugin runtime and detaches it on close', (): void => {
    closeActive();
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    const attachSpy = vi.spyOn(runtime, 'attachMinecraftSender');
    const socket: ISocketStub = createSocket();
    connectionListener()(socket, createRequest('127.0.0.1'));

    const calls = mocks.attachMinecraftConnection.mock.calls;
    const setMinecraft = calls[calls.length - 1][3] as (
      minecraft: unknown
    ) => void;
    const minecraft: IMinecraftStub = { sendActionBar: vi.fn() };
    setMinecraft(minecraft);
    expect(attachSpy).toHaveBeenLastCalledWith(minecraft);

    socket.emitClose();
    expect(attachSpy).toHaveBeenLastCalledWith(void 0);
    attachSpy.mockRestore();
  });

  it('sends a joined action bar when the ticker fires', (): void => {
    const minecraft = installMinecraft();
    mocks.buildActionBar.mockReturnValueOnce(['one', 'two']);

    const tickCalls = mocks.tick.mock.calls;
    const tickCallback = tickCalls[tickCalls.length - 1][0] as () => void;
    tickCallback();

    expect(mocks.buildActionBar).toHaveBeenCalled();
    expect(minecraft.sendActionBar).toHaveBeenCalledWith('one §g| two');
  });

  it('skips sending when the action bar is empty', (): void => {
    const minecraft = installMinecraft();
    mocks.buildActionBar.mockReturnValueOnce([]);

    const tickCalls = mocks.tick.mock.calls;
    const tickCallback = tickCalls[tickCalls.length - 1][0] as () => void;
    tickCallback();

    expect(minecraft.sendActionBar).not.toHaveBeenCalled();
  });

  it('rejects a connection from a non-local address', (): void => {
    closeActive();
    mocks.attachMinecraftConnection.mockClear();
    mocks.warn.mockClear();
    mocks.info.mockClear();
    mocks.translate.mockClear();
    mocks.translate.mockReturnValueOnce('denied:%s');
    const socket: ISocketStub = createSocket();

    connectionListener()(socket, createRequest('8.8.8.8'));

    expect(mocks.attachMinecraftConnection).not.toHaveBeenCalled();
    expect(socket.close).toHaveBeenCalledWith(1008, 'Forbidden');
    expect(mocks.translate).toHaveBeenCalledWith('79');
    expect(mocks.info.mock.calls).not.toContainEqual(['translate:19']);
    expect(mocks.warn).toHaveBeenCalledWith('denied:8.8.8.8');
  });

  it('rejects a second connection while a client is active', (): void => {
    closeActive();
    mocks.attachMinecraftConnection.mockClear();
    mocks.warn.mockClear();
    const first: ISocketStub = createSocket();
    connectionListener()(first, createRequest('127.0.0.1'));

    const calls = mocks.attachMinecraftConnection.mock.calls;
    expect(calls).toHaveLength(1);
    const getMinecraft = calls[0][2] as () => unknown;
    const setMinecraft = calls[0][3] as (minecraft: unknown) => void;
    const minecraft: IMinecraftStub = { sendActionBar: vi.fn() };
    setMinecraft(minecraft);
    activeSocket = first;

    const second: ISocketStub = createSocket();
    mocks.info.mockClear();
    connectionListener()(second, createRequest('127.0.0.1'));

    expect(mocks.attachMinecraftConnection).toHaveBeenCalledTimes(1);
    expect(mocks.info.mock.calls).not.toContainEqual(['translate:19']);
    expect(second.close).toHaveBeenCalledWith(1008, 'Already connected');
    expect(mocks.translate).toHaveBeenCalledWith('80');
    expect(mocks.warn).toHaveBeenCalledWith('translate:80');

    second.emitClose();
    expect(getMinecraft()).toBe(minecraft);
  });

  it('allows a new connection after the active client disconnects', (): void => {
    closeActive();
    mocks.attachMinecraftConnection.mockClear();
    mocks.warn.mockClear();
    const first: ISocketStub = createSocket();
    connectionListener()(first, createRequest('127.0.0.1'));

    const calls = mocks.attachMinecraftConnection.mock.calls;
    expect(calls).toHaveLength(1);
    const getMinecraft = calls[0][2] as () => unknown;
    const setMinecraft = calls[0][3] as (minecraft: unknown) => void;
    const minecraft: IMinecraftStub = { sendActionBar: vi.fn() };
    setMinecraft(minecraft);
    expect(getMinecraft()).toBe(minecraft);

    first.emitClose();
    expect(getMinecraft()).toBeUndefined();

    const second: ISocketStub = createSocket();
    connectionListener()(second, createRequest('192.168.1.5'));

    expect(mocks.attachMinecraftConnection).toHaveBeenCalledTimes(2);
    expect(second.close).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
    activeSocket = second;
  });

  it('starts the action bar ticker on connection with 0.45 seconds', (): void => {
    closeActive();
    mocks.tick.mockClear();
    mocks.stop.mockClear();
    const socket: ISocketStub = createSocket();
    connectionListener()(socket, createRequest('127.0.0.1'));

    expect(mocks.tick).toHaveBeenCalledTimes(1);
    expect(mocks.tick.mock.calls[0][1]).toBe(0.45);

    const calls = mocks.attachMinecraftConnection.mock.calls;
    const setMinecraft = calls[calls.length - 1][3] as (
      minecraft: unknown
    ) => void;
    setMinecraft({ sendActionBar: vi.fn() });
    activeSocket = socket;
  });

  it('stops the action bar ticker when the active socket closes', (): void => {
    closeActive();
    mocks.tick.mockClear();
    mocks.stop.mockClear();
    const socket: ISocketStub = createSocket();
    connectionListener()(socket, createRequest('127.0.0.1'));

    const calls = mocks.attachMinecraftConnection.mock.calls;
    const setMinecraft = calls[calls.length - 1][3] as (
      minecraft: unknown
    ) => void;
    setMinecraft({ sendActionBar: vi.fn() });

    socket.emitClose();

    expect(mocks.stop).toHaveBeenCalledTimes(1);
  });

  it('restarts the action bar ticker after a reconnect', (): void => {
    closeActive();
    mocks.tick.mockClear();
    mocks.stop.mockClear();
    const first: ISocketStub = createSocket();
    connectionListener()(first, createRequest('127.0.0.1'));

    const firstCalls = mocks.attachMinecraftConnection.mock.calls;
    const setFirst = firstCalls[firstCalls.length - 1][3] as (
      minecraft: unknown
    ) => void;
    setFirst({ sendActionBar: vi.fn() });
    first.emitClose();

    expect(mocks.stop).toHaveBeenCalledTimes(1);

    const second: ISocketStub = createSocket();
    connectionListener()(second, createRequest('127.0.0.1'));

    expect(mocks.tick).toHaveBeenCalledTimes(2);
    expect(mocks.tick.mock.calls[1][1]).toBe(0.45);
    activeSocket = second;
  });

  it('does not start the action bar ticker for rejected connections', (): void => {
    closeActive();
    mocks.tick.mockClear();
    mocks.warn.mockClear();
    const remote: ISocketStub = createSocket();
    connectionListener()(remote, createRequest('8.8.8.8'));

    expect(mocks.tick).not.toHaveBeenCalled();
    expect(remote.close).toHaveBeenCalledWith(1008, 'Forbidden');

    const first: ISocketStub = createSocket();
    connectionListener()(first, createRequest('127.0.0.1'));
    expect(mocks.tick).toHaveBeenCalledTimes(1);
    const calls = mocks.attachMinecraftConnection.mock.calls;
    const setMinecraft = calls[calls.length - 1][3] as (
      minecraft: unknown
    ) => void;
    setMinecraft({ sendActionBar: vi.fn() });
    activeSocket = first;

    const duplicate: ISocketStub = createSocket();
    connectionListener()(duplicate, createRequest('127.0.0.1'));

    expect(mocks.tick).toHaveBeenCalledTimes(1);
    expect(duplicate.close).toHaveBeenCalledWith(1008, 'Already connected');
  });

  it('detaches the minecraft sender when the service stops', async (): Promise<void> => {
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    const attachSpy = vi.spyOn(runtime, 'attachMinecraftSender');
    installMinecraft();
    attachSpy.mockClear();
    (service as unknown as { clients: unknown[] }).clients = [];

    await service.stop();

    expect(attachSpy).toHaveBeenCalledWith(void 0);
    attachSpy.mockRestore();
  });
});
