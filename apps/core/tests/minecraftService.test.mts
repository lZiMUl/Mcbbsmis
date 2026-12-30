import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const configValues: Record<string, Record<string, unknown>> = {};
  const resetConfig = (): void => {
    configValues.global = { identifier: '!' };
    configValues.xbox = { username: 'Steve', resourcePack: false };
    configValues.crossPlatform = { geyser: false, floodgate: false };
  };
  resetConfig();

  const get = vi.fn(
    (root: string, key: string): unknown => configValues[root]?.[key]
  );

  return {
    configValues,
    resetConfig,
    get,
    parseCommand: vi.fn(),
    handleChatCommand: vi.fn(),
    createCommandPacket: vi.fn(
      (commandLine: string, requestId: string): string =>
        `packet(${commandLine})#${requestId}`
    ),
    createSubscribePacket: vi.fn(
      (eventName: string): string => `subscribe(${eventName})`
    ),
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    translate: vi.fn((key: string): string => {
      const translations: Record<string, string> = {
        '122': 'Failed to parse Minecraft event JSON',
        '123': 'Ignoring non-object Minecraft event payload',
        '124': 'Ignoring Minecraft event with invalid body',
        '125': 'Ignoring Minecraft event with invalid intercepted body'
      };
      return translations[key] ?? key;
    })
  };
});

vi.mock('../src/config', () => ({
  default: {
    APP_UUID: 'uuid-1',
    get: mocks.get,
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/service/minecraft/chatCommandHandler', () => ({
  handleChatCommand: mocks.handleChatCommand
}));

vi.mock('../src/service/minecraft/commandParser', () => ({
  parseCommand: mocks.parseCommand
}));

vi.mock('../src/service/minecraft/packetFactory', () => ({
  createCommandPacket: mocks.createCommandPacket,
  createSubscribePacket: mocks.createSubscribePacket
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    info: mocks.info,
    error: mocks.error,
    warn: mocks.warn,
    debug: mocks.debug
  }
}));

vi.mock('ws', () => ({
  Server: class MockServer {},
  WebSocket: class MockWebSocket {},
  WebSocketServer: class MockWebSocketServer {}
}));

import MinecraftService from '../src/service/minecraftService';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

function createSocket(): { send: ReturnType<typeof vi.fn> } {
  return { send: vi.fn() };
}

function createService(
  socket: { send: ReturnType<typeof vi.fn> } = createSocket(),
  runtime?: PluginRuntimeService
): { socket: { send: ReturnType<typeof vi.fn> }; service: MinecraftService } {
  return {
    socket,
    service: new MinecraftService(socket as never, runtime)
  };
}

describe('MinecraftService', (): void => {
  beforeEach((): void => {
    mocks.resetConfig();
    mocks.parseCommand.mockReset();
    mocks.handleChatCommand.mockReset();
    mocks.createCommandPacket.mockClear();
    mocks.createSubscribePacket.mockClear();
    mocks.get.mockClear();
    mocks.warn.mockClear();
    mocks.error.mockClear();
    mocks.info.mockClear();
    mocks.debug.mockClear();
  });

  it('subscribes to player messages on construction', (): void => {
    const { socket } = createService();

    expect(mocks.createSubscribePacket).toHaveBeenCalledWith('PlayerMessage');
    expect(socket.send).toHaveBeenCalledWith('subscribe(PlayerMessage)');
  });

  it('delegates command parsing to the parser', (): void => {
    const parsed = { identifier: '!', command: 'help', content: null };
    mocks.parseCommand.mockReturnValue(parsed);
    const { service } = createService();

    expect(service.parseCommand('!help')).toEqual(parsed);
    expect(mocks.parseCommand).toHaveBeenCalledWith(
      '!help',
      expect.any(RegExp)
    );
  });

  it('sends action bars as title commands', (): void => {
    const { service } = createService();

    service.sendActionBar('hello');

    expect(mocks.createCommandPacket).toHaveBeenCalledWith(
      '/title Steve actionbar §fhello',
      'uuid-1'
    );
  });

  it('sends messages as tellraw commands', (): void => {
    const { service } = createService();

    expect(service.sendMessage('hello')).toBe(true);

    const expected = `/tellraw Steve ${JSON.stringify({
      rawtext: [
        { text: '§l§o§b(§l§o§3Mcbbsmis§l§o§b) §f' },
        { text: '§fhello' }
      ]
    })}`;
    expect(mocks.createCommandPacket).toHaveBeenCalledWith(expected, 'uuid-1');
  });

  it('sends plugin messages as tellraw commands without the white color prefix', (): void => {
    const { service } = createService();

    expect(service.sendPluginMessage('§9Plugin §cDemo§d: §bhello')).toBe(true);

    const expected = `/tellraw Steve ${JSON.stringify({
      rawtext: [
        { text: '§l§o§b(§l§o§3Mcbbsmis§l§o§b) §9Plugin §cDemo§d: §bhello' }
      ]
    })}`;
    expect(mocks.createCommandPacket).toHaveBeenCalledWith(expected, 'uuid-1');
  });

  it('returns false when a send interceptor cancels a plugin message', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').send(event => {
      if (event.target === 'message') {
        return { cancel: true };
      }
      return void 0;
    });
    const { service } = createService(createSocket(), runtime);

    expect(service.sendPluginMessage('Plugin alpha: blocked')).toBe(false);
    expect(mocks.createCommandPacket).not.toHaveBeenCalled();
  });

  it('returns false when a send interceptor cancels a message', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').send(event => {
      if (event.target === 'message') {
        return { cancel: true };
      }
      return void 0;
    });
    const { service } = createService(createSocket(), runtime);

    expect(service.sendMessage('blocked')).toBe(false);
    expect(mocks.createCommandPacket).not.toHaveBeenCalled();
  });

  it('normalises command lines to a single leading slash', (): void => {
    const { service } = createService();

    service.sendCommand('/say hi');
    service.sendCommand('say bye');

    expect(mocks.createCommandPacket).toHaveBeenNthCalledWith(
      1,
      '/say hi',
      'uuid-1'
    );
    expect(mocks.createCommandPacket).toHaveBeenNthCalledWith(
      2,
      '/say bye',
      'uuid-1'
    );
  });

  it('rewrites section signs for geyser players', (): void => {
    mocks.configValues.xbox = { username: '.Steve', resourcePack: false };
    mocks.configValues.crossPlatform = { geyser: true, floodgate: false };
    const { service } = createService();

    service.sendCommand('§9hello');

    expect(mocks.createCommandPacket).toHaveBeenCalledWith(
      '/&9hello',
      'uuid-1'
    );
  });

  it('prefixes the player name and rewrites section signs for geyser with floodgate from the first command', (): void => {
    mocks.configValues.xbox = { username: 'Steve', resourcePack: false };
    mocks.configValues.crossPlatform = { geyser: true, floodgate: true };
    const { service } = createService();

    service.sendCommand('§9hello');
    service.sendMessage('§9hello');

    const calls = mocks.createCommandPacket.mock.calls;
    expect(calls[0][0]).toBe('/&9hello');
    expect(calls[1][0]).toContain('tellraw .Steve');
    expect(calls[1][0]).not.toContain('§');
    expect(calls[1][0]).toContain('&9hello');
  });

  it('matches geyser with floodgate senders using the prefixed or raw name', (): void => {
    mocks.configValues.xbox = { username: 'Steve', resourcePack: false };
    mocks.configValues.crossPlatform = { geyser: true, floodgate: true };
    mocks.parseCommand.mockReturnValue({
      identifier: '!',
      command: 'help',
      content: null
    });
    const { service } = createService();

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: '.Steve', type: 'chat' }
      }),
      {} as never
    );
    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).toHaveBeenCalledTimes(2);
  });

  it('matches a dot-prefixed configured geyser player', (): void => {
    mocks.configValues.xbox = { username: '.Steve', resourcePack: false };
    mocks.configValues.crossPlatform = { geyser: true, floodgate: false };
    mocks.parseCommand.mockReturnValue({
      identifier: '!',
      command: 'help',
      content: null
    });
    const { service } = createService();

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: '.Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).toHaveBeenCalledTimes(1);
  });

  it('handles matching chat commands from the configured player', (): void => {
    const result = { identifier: '!', command: 'help', content: null };
    mocks.parseCommand.mockReturnValue(result);
    const { service } = createService();
    const bili = { send: vi.fn() };

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Steve', type: 'chat' }
      }),
      bili as never
    );

    expect(mocks.handleChatCommand).toHaveBeenCalledTimes(1);
    const [parsed, sender, context] = mocks.handleChatCommand.mock.calls[0];
    expect(parsed).toEqual(result);
    expect(sender).toBe(bili);
    expect(context.resourcePack).toBe(false);

    (context.sendMessage as (content: string) => void)('reply');
    expect(mocks.createCommandPacket).toHaveBeenCalledWith(
      expect.stringContaining('tellraw Steve'),
      'uuid-1'
    );
  });

  it('ignores chat messages from other players', (): void => {
    const { service } = createService();

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Alex', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
  });

  it('ignores non-chat events', (): void => {
    const { service } = createService();

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Steve', type: 'event' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
  });

  it('ignores commands with a different identifier', (): void => {
    mocks.parseCommand.mockReturnValue({
      identifier: '?',
      command: 'help',
      content: null
    });
    const { service } = createService();

    service.parseEventResult(
      JSON.stringify({
        body: { message: '?help', sender: 'Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
  });

  it('warns on malformed JSON', (): void => {
    const { service } = createService();

    expect((): void => {
      service.parseEventResult('not json', {} as never);
    }).not.toThrow();

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledTimes(1);
    expect(mocks.warn).toHaveBeenCalledWith(
      { err: expect.any(SyntaxError) },
      'Failed to parse Minecraft event JSON'
    );
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('warns on non-object event payloads', (): void => {
    const { service } = createService();
    const nonObjectMessages: string[] = ['null', '123', '"text"', '[]'];

    for (const message of nonObjectMessages) {
      mocks.warn.mockClear();
      expect((): void => {
        service.parseEventResult(message, {} as never);
      }).not.toThrow();
      expect(mocks.warn).toHaveBeenCalledTimes(1);
      expect(mocks.warn).toHaveBeenCalledWith(
        'Ignoring non-object Minecraft event payload'
      );
    }

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('warns on invalid event bodies', (): void => {
    const { service } = createService();
    const invalidBodyMessages: string[] = [
      '{}',
      '{"body":null}',
      '{"body":[]}',
      '{"body":{}}',
      '{"body":{"message":"!help","sender":"Steve"}}',
      '{"body":{"message":123,"sender":"Steve","type":"chat"}}',
      '{"body":{"message":"!help","sender":null,"type":"chat"}}'
    ];

    for (const message of invalidBodyMessages) {
      mocks.warn.mockClear();
      expect((): void => {
        service.parseEventResult(message, {} as never);
      }).not.toThrow();
      expect(mocks.warn).toHaveBeenCalledTimes(1);
      expect(mocks.warn).toHaveBeenCalledWith(
        'Ignoring Minecraft event with invalid body'
      );
    }

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('silently drops non-chat title event payloads without logging', (): void => {
    const runtime = new PluginRuntimeService();
    const interceptListenSpy = vi.spyOn(runtime, 'interceptListen');
    const { service } = createService(createSocket(), runtime);

    expect((): void => {
      service.parseEventResult(
        JSON.stringify({
          body: {
            message:
              '§f观看人数§d: §b[§f加载中...§b] §g| §f在线人数§d: §b[§f1§b]',
            receiver: 'lZiMUL',
            sender: 'External',
            type: 'title'
          }
        }),
        {} as never
      );
    }).not.toThrow();

    expect(interceptListenSpy).not.toHaveBeenCalled();
    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.info).not.toHaveBeenCalled();
    expect(mocks.debug).not.toHaveBeenCalled();
  });

  it('silently drops command response payloads without logging', (): void => {
    const { service } = createService();

    expect((): void => {
      service.parseEventResult(
        JSON.stringify({
          body: {
            statusCode: 0,
            statusMessage: 'Title command successfully executed'
          }
        }),
        {} as never
      );
    }).not.toThrow();

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.info).not.toHaveBeenCalled();
    expect(mocks.debug).not.toHaveBeenCalled();
  });

  it('silently drops command feedback payloads without logging', (): void => {
    const runtime = new PluginRuntimeService();
    const interceptListenSpy = vi.spyOn(runtime, 'interceptListen');
    const { service } = createService(createSocket(), runtime);

    expect((): void => {
      service.parseEventResult(
        JSON.stringify({
          body: {
            message:
              '§l§o§b(§l§o§3Mcbbsmis§l§o§b) §f§9Danmaku §b[§clZiMUl§b]§d: §b1',
            recipient: ['lZiMUl'],
            statusCode: 0
          }
        }),
        {} as never
      );
    }).not.toThrow();

    expect(interceptListenSpy).not.toHaveBeenCalled();
    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.info).not.toHaveBeenCalled();
    expect(mocks.debug).not.toHaveBeenCalled();
  });

  it('ignores chat events rejected or malformed by a plugin interceptor', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').listen(
      (): {
        data: unknown;
      } => ({ data: { message: '!help', sender: 42, type: 'chat' } })
    );
    const { service } = createService(createSocket(), runtime);

    expect((): void => {
      service.parseEventResult(
        JSON.stringify({
          body: { message: '!help', sender: 'Steve', type: 'chat' }
        }),
        {} as never
      );
    }).not.toThrow();

    expect(mocks.parseCommand).not.toHaveBeenCalled();
    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith(
      'Ignoring Minecraft event with invalid intercepted body'
    );
  });

  it('lets plugins rewrite and cancel outbound sends', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').send(event => {
      if (event.target === 'message') {
        return { content: 'redacted' };
      }
      if (event.target === 'command' && event.content === 'say hi') {
        return { cancel: true };
      }
      return void 0;
    });
    const { service } = createService(createSocket(), runtime);

    service.sendMessage('secret');
    service.sendCommand('say hi');
    service.sendActionBar('bar');

    expect(mocks.createCommandPacket).toHaveBeenCalledTimes(2);
    expect(mocks.createCommandPacket.mock.calls[0][0]).toContain('redacted');
    expect(mocks.createCommandPacket.mock.calls[1][0]).toBe(
      '/title Steve actionbar §fbar'
    );
  });

  it('lets plugins rewrite and cancel incoming chat events', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.source === 'minecraft' && event.event === 'chat') {
        return {
          data: { message: '!help', sender: 'Steve', type: 'chat' }
        };
      }
      return void 0;
    });
    mocks.parseCommand.mockReturnValue({
      identifier: '!',
      command: 'help',
      content: null
    });
    const { service } = createService(createSocket(), runtime);

    service.parseEventResult(
      JSON.stringify({
        body: { message: 'ignored', sender: 'Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.parseCommand).toHaveBeenCalledWith(
      '!help',
      expect.any(RegExp)
    );
    expect(mocks.handleChatCommand).toHaveBeenCalledTimes(1);

    mocks.handleChatCommand.mockClear();
    runtime
      .createInterceptorRegistry('beta')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: ''
      }));

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).not.toHaveBeenCalled();

    runtime
      .createInterceptorRegistry('gamma')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: 'custom'
      }));

    service.parseEventResult(
      JSON.stringify({
        body: { message: '!help', sender: 'Steve', type: 'chat' }
      }),
      {} as never
    );

    expect(mocks.handleChatCommand).not.toHaveBeenCalled();
  });
});
