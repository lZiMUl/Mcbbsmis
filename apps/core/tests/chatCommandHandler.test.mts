import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    translate: ReturnType<typeof vi.fn>;
    handlePluginCommand: ReturnType<typeof vi.fn>;
    handleConfigCommand: ReturnType<typeof vi.fn>;
    handleKeywordCommand: ReturnType<typeof vi.fn>;
    handleSendCommand: ReturnType<typeof vi.fn>;
    handleHelpCommand: ReturnType<typeof vi.fn>;
    resolveAlias: ReturnType<typeof vi.fn>;
  } => ({
    translate: vi.fn((key: string): string => `translated:${key}`),
    handlePluginCommand: vi.fn((): Promise<void> => Promise.resolve()),
    handleConfigCommand: vi.fn(),
    handleKeywordCommand: vi.fn(),
    handleSendCommand: vi.fn(),
    handleHelpCommand: vi.fn(),
    resolveAlias: vi.fn((): string | null => null)
  })
);

vi.mock('../src/service/aliasService', () => ({
  default: {
    getInstance: (): { resolve: ReturnType<typeof vi.fn> } => ({
      resolve: mocks.resolveAlias
    })
  }
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/service/minecraft/pluginCommandHandler', () => ({
  handlePluginCommand: mocks.handlePluginCommand
}));

vi.mock('../src/service/minecraft/configCommandHandler', () => ({
  handleConfigCommand: mocks.handleConfigCommand
}));

vi.mock('../src/service/minecraft/keywordCommandHandler', () => ({
  handleKeywordCommand: mocks.handleKeywordCommand
}));

vi.mock('../src/service/minecraft/sendCommandHandler', () => ({
  handleSendCommand: mocks.handleSendCommand
}));

vi.mock('../src/service/minecraft/helpCommandHandler', () => ({
  handleHelpCommand: mocks.handleHelpCommand
}));

import type BiliSender from 'bili-sender';
import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import type { IPluginCommandInvocation } from '../src/interfaces/IPluginCommandInvocation';
import { handleChatCommand } from '../src/service/minecraft/chatCommandHandler';
import PluginCommandService from '../src/service/pluginCommandService';

describe('handleChatCommand', (): void => {
  let bili: BiliSender;
  let context: IChatCommandContext;

  beforeEach((): void => {
    mocks.handlePluginCommand.mockClear();
    mocks.handleConfigCommand.mockClear();
    mocks.handleKeywordCommand.mockClear();
    mocks.handleSendCommand.mockClear();
    mocks.handleHelpCommand.mockClear();
    mocks.resolveAlias.mockReset();
    mocks.resolveAlias.mockReturnValue(null);
    bili = {
      send: vi.fn()
    } as unknown as BiliSender;
    context = {
      resourcePack: false,
      sendMessage: vi.fn()
    };
  });

  it('forwards help commands to the help command handler', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'help', content: null },
      bili,
      context
    );

    expect(mocks.handleHelpCommand).toHaveBeenCalledWith(context);
  });

  it('forwards send commands to the send command handler', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'send', content: 'hello' },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 'send', content: null },
      bili,
      context
    );

    expect(mocks.handleSendCommand).toHaveBeenNthCalledWith(
      1,
      'hello',
      bili,
      context
    );
    expect(mocks.handleSendCommand).toHaveBeenNthCalledWith(
      2,
      null,
      bili,
      context
    );
  });

  it('answers unknown commands through sendMessage', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'unknown', content: null },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: null, content: null },
      bili,
      context
    );

    expect(context.sendMessage).toHaveBeenNthCalledWith(1, 'translated:20');
    expect(context.sendMessage).toHaveBeenNthCalledWith(2, 'translated:20');
    expect(bili.send).not.toHaveBeenCalled();
  });

  it('forwards config commands to the config command handler', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'config', content: 'danmaku list' },
      bili,
      context
    );

    expect(mocks.handleConfigCommand).toHaveBeenCalledWith(
      'danmaku list',
      context
    );
  });

  it('forwards keyword commands to the keyword command handler', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'keyword', content: 'add hi hello' },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 'keyword', content: null },
      bili,
      context
    );

    expect(mocks.handleKeywordCommand).toHaveBeenNthCalledWith(
      1,
      'add hi hello',
      context
    );
    expect(mocks.handleKeywordCommand).toHaveBeenNthCalledWith(2, '', context);
  });

  it('forwards plugin commands to the plugin command handler', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'plugin', content: 'list' },
      bili,
      context
    );

    expect(mocks.handlePluginCommand).toHaveBeenCalledWith('list', context);
  });

  it('forwards built-in aliases to the matching handlers', (): void => {
    const targets: Record<string, string> = {
      h: 'help',
      s: 'send',
      c: 'config',
      k: 'keyword',
      p: 'plugin'
    };
    mocks.resolveAlias.mockImplementation(
      (command: string | null): string | null =>
        command === null ? null : (targets[command] ?? null)
    );

    handleChatCommand(
      { identifier: '!', command: 'h', content: null },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 's', content: 'hello' },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 'c', content: 'danmaku list' },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 'k', content: 'list' },
      bili,
      context
    );
    handleChatCommand(
      { identifier: '!', command: 'p', content: 'list' },
      bili,
      context
    );

    expect(mocks.handleHelpCommand).toHaveBeenCalledWith(context);
    expect(mocks.handleSendCommand).toHaveBeenCalledWith(
      'hello',
      bili,
      context
    );
    expect(mocks.handleConfigCommand).toHaveBeenCalledWith(
      'danmaku list',
      context
    );
    expect(mocks.handleKeywordCommand).toHaveBeenCalledWith('list', context);
    expect(mocks.handlePluginCommand).toHaveBeenCalledWith('list', context);
  });

  it('forwards custom aliases to the matching handlers', (): void => {
    mocks.resolveAlias.mockImplementation(
      (command: string | null): string | null =>
        command === 'oo' ? 'send' : null
    );

    handleChatCommand(
      { identifier: '!', command: 'oo', content: '你好' },
      bili,
      context
    );

    expect(mocks.resolveAlias).toHaveBeenCalledWith('oo');
    expect(mocks.handleSendCommand).toHaveBeenCalledWith('你好', bili, context);
  });

  it('dispatches registered plugin commands and keeps unknown commands invalid', async (): Promise<void> => {
    const commandService: PluginCommandService = new PluginCommandService();
    const received: IPluginCommandInvocation[] = [];
    const command = commandService.register('demo', 'hello');
    command.option('-v, --version', 'Show version', false);
    command.commandGroup('world', 'World', () => {});
    command.execute((invocation: IPluginCommandInvocation): void => {
      received.push(invocation);
      invocation.sendMessage('plugin reply');
    });

    handleChatCommand(
      { identifier: '!', command: 'hello', content: 'world -v' },
      bili,
      context,
      commandService
    );
    await Promise.resolve();

    expect(received).toHaveLength(1);
    expect(received[0]?.name).toBe('hello');
    expect(received[0]?.options).toEqual({ v: true });
    expect(received[0]?.subcommands).toEqual({
      cmd: 'world',
      path: ['world'],
      args: []
    });
    expect(context.sendMessage).toHaveBeenCalledWith('plugin reply');

    handleChatCommand(
      { identifier: '!', command: 'unknown', content: null },
      bili,
      context,
      commandService
    );
    expect(context.sendMessage).toHaveBeenCalledWith('translated:20');
  });
});
