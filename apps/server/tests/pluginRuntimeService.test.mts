import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IInterceptedListen } from '../src/interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../src/interfaces/IInterceptedSend';
import type { ISendDanmaku } from '../src/interfaces/ISendDanmaku';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

describe('PluginRuntimeService', (): void => {
  let runtime: PluginRuntimeService;

  beforeEach((): void => {
    runtime = new PluginRuntimeService();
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

  it('rewrites and cancels listened events', (): void => {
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
      cancelled: false,
      data: { uname: 'rewritten' }
    });

    runtime
      .createInterceptorRegistry('beta')
      .listen((): { cancel: boolean } => ({
        cancel: true
      }));
    const cancelled: IInterceptedListen = runtime.interceptListen({
      source: 'minecraft',
      event: 'chat',
      data: { message: 'hi', sender: 'Steve', type: 'chat' }
    });
    expect(cancelled.cancelled).toBe(true);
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
});
