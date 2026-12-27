import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { getNameByCode: ReturnType<typeof vi.fn> } => ({
  getNameByCode: vi.fn((code: string): string => `name:${code}`)
}));

vi.mock('../src/config', () => ({
  default: {
    EMOJIS: {
      getNameByCode: mocks.getNameByCode
    }
  }
}));

import type BiliSender from 'bili-sender';
import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import type { ISendInterceptEvent } from '../src/interfaces/ISendInterceptEvent';
import type { ISendInterceptResult } from '../src/interfaces/ISendInterceptResult';
import { handleSendCommand } from '../src/service/minecraft/sendCommandHandler';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

describe('handleSendCommand', (): void => {
  let sent: Array<string>;
  let bili: BiliSender;
  let context: IChatCommandContext;
  let owners: Array<string>;

  beforeEach((): void => {
    sent = [];
    owners = [];
    mocks.getNameByCode.mockClear();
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

  afterEach((): void => {
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    for (const owner of owners) {
      runtime.unregisterOwner(owner);
    }
  });

  it('sends plain content when resource pack is disabled', (): void => {
    handleSendCommand('hello', bili, context);

    expect(sent).toEqual(['hello']);
  });

  it('replaces emoji glyphs with emoji names when resource pack is enabled', (): void => {
    const emoji: string = String.fromCharCode(0xef00);
    const resourceContext: IChatCommandContext = {
      resourcePack: true,
      sendMessage: vi.fn()
    };

    handleSendCommand(`a${emoji}b`, bili, resourceContext);

    expect(mocks.getNameByCode).toHaveBeenCalledWith(emoji);
    expect(sent).toEqual(['aname:' + emoji + 'b']);
  });

  it('sends content rewritten by a plugin send interceptor', (): void => {
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    owners.push('test-send-rewrite');
    runtime
      .createInterceptorRegistry('test-send-rewrite')
      .send((event: ISendInterceptEvent): ISendInterceptResult => ({
        content: `${event.content}!`
      }));

    handleSendCommand('hello', bili, context);

    expect(sent).toEqual(['hello!']);
  });

  it('skips sending when a plugin send interceptor cancels', (): void => {
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    owners.push('test-send-cancel');
    runtime
      .createInterceptorRegistry('test-send-cancel')
      .send((): ISendInterceptResult => ({ cancel: true }));

    handleSendCommand('hello', bili, context);

    expect(sent).toEqual([]);
  });

  it('skips sending and does not throw when content is null', (): void => {
    const runtime: PluginRuntimeService = PluginRuntimeService.getInstance();
    const interceptSpy = vi.spyOn(runtime, 'interceptSend');

    expect((): void => {
      handleSendCommand(null, bili, context);
    }).not.toThrow();
    expect(sent).toEqual([]);
    expect(interceptSpy).not.toHaveBeenCalled();
    interceptSpy.mockRestore();
  });

  it('tolerates a missing bili sender', (): void => {
    expect((): void => {
      handleSendCommand('hello', void 0 as unknown as BiliSender, context);
    }).not.toThrow();
  });
});
