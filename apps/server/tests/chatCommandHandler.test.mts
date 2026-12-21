import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    translate: ReturnType<typeof vi.fn>;
    handlePluginCommand: ReturnType<typeof vi.fn>;
    handleConfigCommand: ReturnType<typeof vi.fn>;
    handleKeywordCommand: ReturnType<typeof vi.fn>;
    handleSendCommand: ReturnType<typeof vi.fn>;
    handleHelpCommand: ReturnType<typeof vi.fn>;
  } => ({
    translate: vi.fn((key: string): string => `translated:${key}`),
    handlePluginCommand: vi.fn((): Promise<void> => Promise.resolve()),
    handleConfigCommand: vi.fn(),
    handleKeywordCommand: vi.fn(),
    handleSendCommand: vi.fn(),
    handleHelpCommand: vi.fn()
  })
);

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
import { handleChatCommand } from '../src/service/minecraft/chatCommandHandler';

describe('handleChatCommand', (): void => {
  let bili: BiliSender;
  let context: IChatCommandContext;

  beforeEach((): void => {
    mocks.handlePluginCommand.mockClear();
    mocks.handleConfigCommand.mockClear();
    mocks.handleKeywordCommand.mockClear();
    mocks.handleSendCommand.mockClear();
    mocks.handleHelpCommand.mockClear();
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

    expect(context.sendMessage).toHaveBeenNthCalledWith(1, 'translated:#20');
    expect(context.sendMessage).toHaveBeenNthCalledWith(2, 'translated:#20');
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
});
