import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    translate: ReturnType<typeof vi.fn>;
    getNameByCode: ReturnType<typeof vi.fn>;
    handlePluginCommand: ReturnType<typeof vi.fn>;
    handleConfigCommand: ReturnType<typeof vi.fn>;
    handleKeywordCommand: ReturnType<typeof vi.fn>;
  } => ({
    translate: vi.fn((key: string): string => `translated:${key}`),
    getNameByCode: vi.fn((code: string): string => `name:${code}`),
    handlePluginCommand: vi.fn((): Promise<void> => Promise.resolve()),
    handleConfigCommand: vi.fn(),
    handleKeywordCommand: vi.fn()
  })
);

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    },
    EMOJIS: {
      getNameByCode: mocks.getNameByCode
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

import type BiliSender from 'bili-sender';
import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import type { ICommandResult } from '../src/interfaces/ICommandResult';
import { handleChatCommand } from '../src/service/minecraft/chatCommandHandler';

describe('handleChatCommand', (): void => {
  let sent: Array<string>;
  let bili: BiliSender;
  let context: IChatCommandContext;

  beforeEach((): void => {
    sent = [];
    mocks.handlePluginCommand.mockClear();
    mocks.handleConfigCommand.mockClear();
    mocks.handleKeywordCommand.mockClear();
    bili = {
      send: vi.fn((content: string): void => {
        sent.push(content);
      })
    } as unknown as BiliSender;
    context = {
      resourcePack: false,
      sendMessage: vi.fn()
    };
  });

  it('answers help with the available command usages', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'help', content: null },
      bili,
      context
    );

    expect(context.sendMessage).toHaveBeenNthCalledWith(
      1,
      '§9Helper §atranslated:#57'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      2,
      '§9Helper §atranslated:#58'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      3,
      '§9Helper §atranslated:#43'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      4,
      '§9Helper §atranslated:#59'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      5,
      '§9Helper §atranslated:#35'
    );
  });

  it('sends plain content for send when resource pack is disabled', (): void => {
    handleChatCommand(
      { identifier: '!', command: 'send', content: 'hello' },
      bili,
      context
    );

    expect(bili.send).toHaveBeenCalledWith('hello');
  });

  it('replaces emoji glyphs with emoji names when resource pack is enabled', (): void => {
    const emoji: string = String.fromCharCode(0xef00);
    const resourceContext: IChatCommandContext = {
      resourcePack: true,
      sendMessage: vi.fn()
    };

    handleChatCommand(
      { identifier: '!', command: 'send', content: `a${emoji}b` },
      bili,
      resourceContext
    );

    expect(mocks.getNameByCode).toHaveBeenCalledWith(emoji);
    expect(bili.send).toHaveBeenCalledWith('aname:' + emoji + 'b');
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

  it('tolerates a missing bili sender for send commands', (): void => {
    expect((): void => {
      handleChatCommand(
        { identifier: '!', command: 'send', content: 'hello' },
        void 0 as unknown as BiliSender,
        context
      );
    }).not.toThrow();
  });
});
