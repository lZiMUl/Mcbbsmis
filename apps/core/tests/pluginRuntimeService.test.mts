import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { warn: ReturnType<typeof vi.fn> } => ({
  warn: vi.fn()
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string => {
        const translations: Record<string, string> = {
          '133':
            '[plugin] Re-entrant danmaku send intercepted; dropped the nested send.',
          '134': '[plugin] Send interceptor failed for %s: %s',
          '135': '[plugin] Listen interceptor failed for %s: %s',
          '136': '[plugin] Dropped danmaku from inactive owner %s.',
          '137': '[plugin] Dropped re-entrant danmaku from %s.',
          '138': '[plugin] Dropped danmaku from %s: rate limit exceeded.',
          '139': '[plugin] Danmaku listener failed for %s: %s',
          '140':
            '[plugin] %s returned a Promise for %s; async handlers are not supported and the result was ignored.',
          '141': '[plugin] %s rejected asynchronously for %s: %s',
          '169': '[plugin] Dropped game chat message from inactive owner %s.'
        };
        return translations[key] ?? key;
      }
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    warn: mocks.warn
  }
}));

import type { IInterceptedListen } from '../src/interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../src/interfaces/IInterceptedSend';
import type { ISendDanmaku } from '../src/interfaces/ISendDanmaku';
import type { ISendInterceptEvent } from '../src/interfaces/ISendInterceptEvent';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

describe('PluginRuntimeService', (): void => {
  let runtime: PluginRuntimeService;

  beforeEach((): void => {
    runtime = new PluginRuntimeService();
    mocks.warn.mockReset();
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it('rewrites send content through interceptors in registration order', (): void => {
    const calls: string[] = [];
    runtime
      .createInterceptorRegistry('alpha')
      .send((event): { content: string } => {
        calls.push(`first:${event.target}:${event.content}`);
        return { content: `${event.content}-one` };
      });
    runtime
      .createInterceptorRegistry('beta')
      .send((event): { content: string } => {
        calls.push(`second:${event.target}:${event.content}`);
        return { content: `${event.content}-two` };
      });

    const result: IInterceptedSend = runtime.interceptSend({
      target: 'message',
      content: 'hello'
    });

    expect(result).toEqual({ cancelled: false, content: 'hello-one-two' });
    expect(calls).toEqual(['first:message:hello', 'second:message:hello-one']);
  });

  it('cancels sends and skips later interceptors', (): void => {
    runtime
      .createInterceptorRegistry('alpha')
      .send((): { cancel: boolean } => ({
        cancel: true
      }));
    const later = vi.fn();
    runtime.createInterceptorRegistry('beta').send(later);

    const result: IInterceptedSend = runtime.interceptSend({
      target: 'command',
      content: 'say hi'
    });

    expect(result).toEqual({ cancelled: true, content: 'say hi' });
    expect(later).not.toHaveBeenCalled();
  });

  it('logs and skips failing send interceptors', (): void => {
    runtime.createInterceptorRegistry('broken').send((): void => {
      throw new Error('boom');
    });
    runtime
      .createInterceptorRegistry('alpha')
      .send((): { content: string } => ({
        content: 'fixed'
      }));

    const result: IInterceptedSend = runtime.interceptSend({
      target: 'danmaku',
      content: 'original'
    });

    expect(result).toEqual({ cancelled: false, content: 'fixed' });
  });

  it('rewrites and suppresses listened events', (): void => {
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.source === 'bilibili' && event.event === 'SEND_DANMAKU') {
        return {
          data: {
            ...(event.data as Record<string, unknown>),
            uname: 'rewritten'
          }
        };
      }
      return void 0;
    });

    const rewritten: IInterceptedListen = runtime.interceptListen({
      source: 'bilibili',
      event: 'SEND_DANMAKU',
      data: { uname: 'original' }
    });
    expect(rewritten).toEqual({
      suppressed: false,
      data: { uname: 'rewritten' }
    });

    runtime
      .createInterceptorRegistry('beta')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: ''
      }));
    const cancelled: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: { message: 'hi', sender: 'Steve', type: 'chat' }
    });
    expect(cancelled.suppressed).toBe(true);
  });

  it('keeps running listen interceptors after cancel and isolates the original data', (): void => {
    const calls: string[] = [];
    const received: unknown[] = [];
    runtime.createInterceptorRegistry('alpha').listen(
      (event): { cancel: true; data: string } => {
        calls.push('cancel');
        received.push(event.data);
        return { cancel: true, data: 'first-rewrite' };
      },
      { priority: 3 }
    );
    runtime.createInterceptorRegistry('beta').listen(
      (event): { data: unknown } => {
        calls.push('rewrite');
        received.push(event.data);
        return { data: 'second-rewrite' };
      },
      { priority: 2 }
    );
    runtime.createInterceptorRegistry('gamma').listen(
      (event): void => {
        calls.push('observer');
        received.push(event.data);
      },
      { priority: 1 }
    );

    const result: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });

    expect(calls).toEqual(['cancel', 'rewrite', 'observer']);
    expect(received).toEqual(['original', 'original', 'original']);
    expect(result).toEqual({
      suppressed: true,
      data: 'second-rewrite',
      override: 'first-rewrite'
    });
  });

  it('derives an override only from a cancel with non-empty string data', (): void => {
    runtime
      .createInterceptorRegistry('alpha')
      .listen(((): unknown => ({ cancel: true })) as never);
    const noData: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });
    expect(noData).toEqual({ suppressed: true, data: 'original' });
    expect(noData.override).toBeUndefined();

    runtime
      .createInterceptorRegistry('beta')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: ''
      }));
    const empty: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });
    expect(empty).toEqual({ suppressed: true, data: 'original' });
    expect(empty.override).toBeUndefined();

    runtime
      .createInterceptorRegistry('delta')
      .listen(((): unknown => ({ cancel: true, data: 123 })) as never);
    const nonString: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });
    expect(nonString).toEqual({ suppressed: true, data: 'original' });
    expect(nonString.override).toBeUndefined();

    runtime
      .createInterceptorRegistry('gamma')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: 'custom'
      }));
    const overridden: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });
    expect(overridden).toEqual({
      suppressed: true,
      data: 'original',
      override: 'custom'
    });
  });

  it('lets the last cancel interceptor decide the override', (): void => {
    runtime
      .createInterceptorRegistry('alpha')
      .listen(
        (): { cancel: true; data: string } => ({ cancel: true, data: 'A' }),
        { priority: 2 }
      );
    runtime
      .createInterceptorRegistry('beta')
      .listen(
        (): { cancel: true; data: string } => ({ cancel: true, data: '' }),
        { priority: 1 }
      );
    const noOverride: IInterceptedListen = runtime.interceptListen({
      source: 'bilibili',
      event: 'USER_FOLLOW',
      data: 'original'
    });
    expect(noOverride).toEqual({ suppressed: true, data: 'original' });
    expect(noOverride.override).toBeUndefined();

    runtime.unregisterOwner('alpha');
    runtime.unregisterOwner('beta');
    runtime
      .createInterceptorRegistry('gamma')
      .listen(
        (): { cancel: true; data: string } => ({ cancel: true, data: '' }),
        { priority: 2 }
      );
    runtime
      .createInterceptorRegistry('delta')
      .listen(
        (): { cancel: true; data: string } => ({ cancel: true, data: 'B' }),
        { priority: 1 }
      );
    const overridden: IInterceptedListen = runtime.interceptListen({
      source: 'bilibili',
      event: 'USER_FOLLOW',
      data: 'original'
    });
    expect(overridden).toEqual({
      suppressed: true,
      data: 'original',
      override: 'B'
    });
  });

  it('keeps non-cancel data rewrites working alongside a cancel override', (): void => {
    runtime.createInterceptorRegistry('alpha').listen(
      (): { cancel: true; data: string } => ({
        cancel: true,
        data: 'custom'
      }),
      { priority: 2 }
    );
    runtime.createInterceptorRegistry('beta').listen(
      (event): { data: unknown } => ({
        data: `${String(event.data)}-rewritten`
      }),
      { priority: 1 }
    );

    const result: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });

    expect(result).toEqual({
      suppressed: true,
      data: 'original-rewritten',
      override: 'custom'
    });
  });

  it('sends danmaku through interceptors and the attached sender', async (): Promise<void> => {
    const send = vi.fn((): Promise<boolean> => Promise.resolve(true));
    runtime.attachBiliSender({ send } as never);
    runtime
      .createInterceptorRegistry('alpha')
      .send((event): { content: string } => ({
        content: `[plugin] ${event.content}`
      }));

    await expect(runtime.createDanmakuApi('alpha').send('hello')).resolves.toBe(
      true
    );
    expect(send).toHaveBeenCalledWith('[plugin] hello');
  });

  it('does not send danmaku when cancelled or when no sender is attached', async (): Promise<void> => {
    await expect(
      runtime.createDanmakuApi('alpha').send('hello')
    ).rejects.toThrow('Bilibili sender is not available.');

    const send = vi.fn((): Promise<boolean> => Promise.resolve(true));
    runtime.attachBiliSender({ send } as never);
    runtime
      .createInterceptorRegistry('alpha')
      .send((): { cancel: boolean } => ({
        cancel: true
      }));

    await expect(runtime.createDanmakuApi('alpha').send('hello')).resolves.toBe(
      false
    );
    expect(send).not.toHaveBeenCalled();
  });

  it('notifies danmaku listeners and removes registrations by owner', (): void => {
    const alphaListener = vi.fn();
    const betaListener = vi.fn();
    runtime.createDanmakuApi('alpha').on(alphaListener);
    runtime.createDanmakuApi('beta').on(betaListener);

    const danmaku: ISendDanmaku = {
      danmu: 'hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };
    runtime.notifyDanmaku(danmaku);
    expect(alphaListener).toHaveBeenCalledWith(danmaku);
    expect(betaListener).toHaveBeenCalledWith(danmaku);

    runtime.unregisterOwner('alpha');
    runtime.notifyDanmaku(danmaku);
    expect(alphaListener).toHaveBeenCalledTimes(1);
    expect(betaListener).toHaveBeenCalledTimes(2);
  });

  it('removes a single interceptor through its dispose function', (): void => {
    const handler = vi.fn();
    const dispose: () => void = runtime
      .createInterceptorRegistry('alpha')
      .send(handler);

    runtime.interceptSend({ target: 'message', content: 'one' });
    dispose();
    runtime.interceptSend({ target: 'message', content: 'two' });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('logs and skips failing danmaku listeners', (): void => {
    runtime.createDanmakuApi('broken').on((): void => {
      throw new Error('boom');
    });
    const listener = vi.fn();
    runtime.createDanmakuApi('alpha').on(listener);

    runtime.notifyDanmaku({
      danmu: 'hi',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('runs send interceptors by descending priority with stable ties', (): void => {
    const calls: string[] = [];
    const alpha = runtime.createInterceptorRegistry('alpha');
    alpha.send((event: ISendInterceptEvent): { content: string } => {
      calls.push('default');
      return { content: `${event.content}-default` };
    });
    alpha.send(
      (event: ISendInterceptEvent): { content: string } => {
        calls.push('low');
        return { content: `${event.content}-low` };
      },
      { priority: -1 }
    );
    runtime.createInterceptorRegistry('beta').send(
      (event: ISendInterceptEvent): { content: string } => {
        calls.push('high-first');
        return { content: `${event.content}-high1` };
      },
      { priority: 10 }
    );
    runtime.createInterceptorRegistry('gamma').send(
      (event: ISendInterceptEvent): { content: string } => {
        calls.push('high-second');
        return { content: `${event.content}-high2` };
      },
      { priority: 10 }
    );

    const result: IInterceptedSend = runtime.interceptSend({
      target: 'message',
      content: 'start'
    });

    expect(calls).toEqual(['high-first', 'high-second', 'default', 'low']);
    expect(result).toEqual({
      cancelled: false,
      content: 'start-high1-high2-default-low'
    });
  });

  it('runs listen interceptors by descending priority with stable ties', (): void => {
    const calls: string[] = [];
    const received: unknown[] = [];
    runtime.createInterceptorRegistry('alpha').listen(
      (event: { data: unknown }): { data: unknown } => {
        calls.push('low');
        received.push(event.data);
        return { data: `${String(event.data)}-low` };
      },
      { priority: 1 }
    );
    runtime
      .createInterceptorRegistry('beta')
      .listen((event): { data: unknown } => {
        calls.push('default');
        received.push(event.data);
        return { data: `${String(event.data)}-default` };
      });
    runtime.createInterceptorRegistry('gamma').listen(
      (event: { data: unknown }): { data: unknown } => {
        calls.push('high');
        received.push(event.data);
        return { data: `${String(event.data)}-high` };
      },
      { priority: 5 }
    );

    const result: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'start'
    });

    expect(calls).toEqual(['high', 'low', 'default']);
    expect(received).toEqual(['start', 'start', 'start']);
    expect(result).toEqual({
      suppressed: false,
      data: 'start-default'
    });
  });

  it('ignores thenable interceptor results, warns, and keeps other interceptors running', async (): Promise<void> => {
    runtime
      .createInterceptorRegistry('resolving')
      .send(((): Promise<{ content: string }> =>
        Promise.resolve({ content: 'ignored' })) as never);
    runtime
      .createInterceptorRegistry('rejecting')
      .send(((): Promise<never> =>
        Promise.reject(new Error('async boom'))) as never);
    runtime
      .createInterceptorRegistry('alpha')
      .send((event: ISendInterceptEvent): { content: string } => ({
        content: `${event.content}-fixed`
      }));

    const result: IInterceptedSend = runtime.interceptSend({
      target: 'message',
      content: 'hello'
    });

    expect(result).toEqual({ cancelled: false, content: 'hello-fixed' });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('async handlers are not supported')
    );
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('async boom')
    );
  });

  it('ignores thenable listen interceptor results and keeps other interceptors running', async (): Promise<void> => {
    runtime
      .createInterceptorRegistry('rejecting')
      .listen(((): Promise<never> =>
        Promise.reject(new Error('listen boom'))) as never);
    runtime
      .createInterceptorRegistry('alpha')
      .listen((): { data: unknown } => ({
        data: 'fixed'
      }));

    const result: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: 'original'
    });

    expect(result).toEqual({ suppressed: false, data: 'fixed' });
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('async handlers are not supported')
    );
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('listen boom')
    );
  });

  it('drops danmaku from inactive or unknown owners after unregister', async (): Promise<void> => {
    const send = vi.fn((): Promise<boolean> => Promise.resolve(true));
    runtime.attachBiliSender({ send } as never);
    const api = runtime.createDanmakuApi('alpha');
    runtime.unregisterOwner('alpha');

    await expect(api.send('hello')).resolves.toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('inactive owner alpha')
    );

    await expect(runtime.sendDanmaku('ghost', 'ghost-owner')).resolves.toBe(
      false
    );
    expect(send).not.toHaveBeenCalled();

    runtime.registerOwner('gamma');
    await expect(runtime.sendDanmaku('hi', 'gamma')).resolves.toBe(true);
    expect(send).toHaveBeenCalledWith('hi');
  });

  it('rate limits danmaku per owner and allows sending again after the window', async (): Promise<void> => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(100_000);
    const send = vi.fn((): Promise<boolean> => Promise.resolve(true));
    runtime.attachBiliSender({ send } as never);
    const alpha = runtime.createDanmakuApi('alpha');
    const beta = runtime.createDanmakuApi('beta');

    for (let index: number = 0; index < 5; index += 1) {
      await expect(alpha.send(`msg-${index}`)).resolves.toBe(true);
    }
    await expect(alpha.send('over-limit')).resolves.toBe(false);
    expect(send).toHaveBeenCalledTimes(5);
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('rate limit exceeded')
    );

    await expect(beta.send('beta-msg')).resolves.toBe(true);
    expect(send).toHaveBeenCalledTimes(6);

    nowSpy.mockReturnValue(100_000 + 10_001);
    await expect(alpha.send('after-window')).resolves.toBe(true);
    expect(send).toHaveBeenCalledTimes(7);
  });

  it('drops re-entrant danmaku sends from inside a danmaku interceptor', async (): Promise<void> => {
    const send = vi.fn((): Promise<boolean> => Promise.resolve(true));
    runtime.attachBiliSender({ send } as never);
    const api = runtime.createDanmakuApi('alpha');
    let nestedResult: Promise<boolean> | undefined = void 0;
    runtime
      .createInterceptorRegistry('alpha')
      .send((event: ISendInterceptEvent): { content: string } => {
        nestedResult = api.send('nested');
        return { content: `${event.content}!` };
      });

    await expect(api.send('outer')).resolves.toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('outer!');
    await expect(nestedResult).resolves.toBe(false);
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('re-entrant danmaku')
    );
  });

  it('sends game chat through the attached minecraft sender with the plugin label', async (): Promise<void> => {
    const sendPluginMessage = vi.fn((): boolean => true);
    runtime.attachMinecraftSender({ sendPluginMessage } as never);

    await expect(runtime.createChatApi('alpha').send('hello')).resolves.toBe(
      true
    );
    expect(sendPluginMessage).toHaveBeenCalledWith(
      '§9Plugin §calpha§d: §bhello'
    );
  });

  it('returns false when the minecraft sender cancels the chat message', async (): Promise<void> => {
    const sendPluginMessage = vi.fn((): boolean => false);
    runtime.attachMinecraftSender({ sendPluginMessage } as never);

    await expect(runtime.createChatApi('alpha').send('hello')).resolves.toBe(
      false
    );
    expect(sendPluginMessage).toHaveBeenCalledWith(
      '§9Plugin §calpha§d: §bhello'
    );
  });

  it('drops game chat from inactive owners and warns', async (): Promise<void> => {
    const sendPluginMessage = vi.fn((): boolean => true);
    runtime.attachMinecraftSender({ sendPluginMessage } as never);
    const api = runtime.createChatApi('alpha');
    runtime.unregisterOwner('alpha');

    await expect(api.send('hello')).resolves.toBe(false);
    expect(sendPluginMessage).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith(
      expect.stringContaining('inactive owner alpha')
    );
  });

  it('returns false when no minecraft sender is attached', async (): Promise<void> => {
    await expect(runtime.createChatApi('alpha').send('hello')).resolves.toBe(
      false
    );
  });

  it('detaches the minecraft sender on clear', async (): Promise<void> => {
    const sendPluginMessage = vi.fn((): boolean => true);
    runtime.attachMinecraftSender({ sendPluginMessage } as never);
    const api = runtime.createChatApi('alpha');

    runtime.clear();

    await expect(api.send('hello')).resolves.toBe(false);
    expect(sendPluginMessage).not.toHaveBeenCalled();
  });
});
