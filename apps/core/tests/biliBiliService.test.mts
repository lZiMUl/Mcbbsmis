import { EventEmitter } from 'node:events';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const bindBiliSocketEvents = vi.fn();
  const debounce = vi.fn();
  const decode = vi.fn();

  class MockGiftDebouncer {
    public readonly debounce = debounce;
  }

  class MockInteractWordDecoder {
    public readonly decode = decode;
  }

  return {
    bindBiliSocketEvents,
    debounce,
    decode,
    MockGiftDebouncer,
    MockInteractWordDecoder
  };
});

vi.mock('../src/service/bilibili/socketEventBindings', () => ({
  bindBiliSocketEvents: mocks.bindBiliSocketEvents
}));

vi.mock('../src/service/bilibili/giftDebouncer', () => ({
  default: mocks.MockGiftDebouncer
}));

vi.mock('../src/service/bilibili/interactWordDecoder', () => ({
  default: mocks.MockInteractWordDecoder
}));

import { ELiveEvent } from '../src/enums/ELiveEvent';
import type { ISendDanmaku } from '../src/interfaces/ISendDanmaku';
import BiliBiliService from '../src/service/biliBiliService';
import PluginRuntimeService from '../src/service/pluginRuntimeService';

describe('BiliBiliService', (): void => {
  beforeEach((): void => {
    mocks.bindBiliSocketEvents.mockClear();
    mocks.debounce.mockClear();
  });

  it('binds socket events with a decoder on construction', (): void => {
    const socket = {};

    const service = new BiliBiliService(socket as never);

    expect(mocks.bindBiliSocketEvents).toHaveBeenCalledTimes(1);
    const [boundSocket, emitter, decoder] =
      mocks.bindBiliSocketEvents.mock.calls[0];
    expect(boundSocket).toBe(socket);
    expect(emitter).toBe(service);
    expect(decoder).toBeInstanceOf(mocks.MockInteractWordDecoder);
  });

  it('is an event emitter', (): void => {
    const service = new BiliBiliService({} as never);

    expect(service).toBeInstanceOf(EventEmitter);
  });

  it('adds a listener only when the service is enabled', (): void => {
    const service = new BiliBiliService({} as never);
    const callback = vi.fn();

    service.addService(ELiveEvent.USER_JOIN, callback, true);

    expect(service.listenerCount(ELiveEvent.USER_JOIN)).toBe(1);

    service.emit(ELiveEvent.USER_JOIN, { uname: 'alice' });

    expect(callback).toHaveBeenCalledWith({ uname: 'alice' }, false, void 0);
  });

  it('ignores disabled services', (): void => {
    const service = new BiliBiliService({} as never);
    const callback = vi.fn();

    service.addService(ELiveEvent.USER_JOIN, callback);
    service.addService(ELiveEvent.USER_FOLLOW, callback, false);

    expect(service.listenerCount(ELiveEvent.USER_JOIN)).toBe(0);
    expect(service.listenerCount(ELiveEvent.USER_FOLLOW)).toBe(0);

    service.emit(ELiveEvent.USER_JOIN, { uname: 'alice' });

    expect(callback).not.toHaveBeenCalled();
  });

  it('delegates gift debouncing to the debouncer', (): void => {
    const service = new BiliBiliService({} as never);
    const callback = vi.fn();
    const gift = {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 1
    };

    service.giftDebounce(callback, gift);

    expect(mocks.debounce).toHaveBeenCalledWith(callback, gift, false, void 0);

    service.giftDebounce(callback, gift, true);

    expect(mocks.debounce).toHaveBeenCalledWith(callback, gift, true, void 0);
  });

  it('lets plugins rewrite and suppress emitted events', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.event === ELiveEvent.USER_JOIN) {
        return { data: { uname: 'rewritten' } };
      }
      return void 0;
    });
    const service = new BiliBiliService({} as never, runtime);
    const callback = vi.fn();
    service.addService(ELiveEvent.USER_JOIN, callback, true);

    service.emit(ELiveEvent.USER_JOIN, { uname: 'alice' });
    expect(callback).toHaveBeenCalledWith(
      { uname: 'rewritten' },
      false,
      void 0
    );

    callback.mockClear();
    runtime
      .createInterceptorRegistry('beta')
      .listen((): { cancel: true; data: string } => ({
        cancel: true,
        data: ''
      }));

    service.emit(ELiveEvent.USER_JOIN, { uname: 'alice' });
    expect(callback).toHaveBeenCalledWith({ uname: 'rewritten' }, true, void 0);
  });

  it('forwards incoming danmaku to plugin danmaku listeners', (): void => {
    const runtime = new PluginRuntimeService();
    const listener = vi.fn();
    runtime.createDanmakuApi('alpha').on(listener);
    runtime.createInterceptorRegistry('beta').listen(event => {
      if (
        event.source === 'bilibili' &&
        event.event === ELiveEvent.SEND_DANMAKU
      ) {
        return {
          data: { ...(event.data as ISendDanmaku), uname: 'rewritten' }
        };
      }
      return void 0;
    });
    const service = new BiliBiliService({} as never, runtime);
    const danmaku: ISendDanmaku = {
      danmu: 'hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    service.emit(ELiveEvent.SEND_DANMAKU, danmaku);

    expect(listener).toHaveBeenCalledWith(danmaku);
  });

  it('isolates the original data from listen rewrites for other listeners and danmaku listeners', (): void => {
    const runtime = new PluginRuntimeService();
    const seen: unknown[] = [];
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (
        event.source === 'bilibili' &&
        event.event === ELiveEvent.SEND_DANMAKU
      ) {
        return {
          data: { ...(event.data as ISendDanmaku), uname: 'rewritten' }
        };
      }
      return void 0;
    });
    runtime.createInterceptorRegistry('beta').listen(event => {
      if (
        event.source === 'bilibili' &&
        event.event === ELiveEvent.SEND_DANMAKU
      ) {
        seen.push(event.data);
      }
    });
    const danmakuListener = vi.fn();
    runtime.createDanmakuApi('alpha').on(danmakuListener);
    const service = new BiliBiliService({} as never, runtime);
    const serviceCallback = vi.fn();
    service.addService(ELiveEvent.SEND_DANMAKU, serviceCallback, true);
    const danmaku: ISendDanmaku = {
      danmu: 'hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    service.emit(ELiveEvent.SEND_DANMAKU, danmaku);

    expect(seen).toEqual([danmaku]);
    expect(danmakuListener).toHaveBeenCalledWith(danmaku);
    expect(serviceCallback).toHaveBeenCalledWith(
      { ...danmaku, uname: 'rewritten' },
      false,
      void 0
    );
  });

  it('forwards a cancel override to emitted listeners', (): void => {
    const runtime = new PluginRuntimeService();
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (
        event.source === 'bilibili' &&
        event.event === ELiveEvent.USER_FOLLOW
      ) {
        return { cancel: true, data: 'custom follow' };
      }
      return void 0;
    });
    const service = new BiliBiliService({} as never, runtime);
    const callback = vi.fn();
    service.addService(ELiveEvent.USER_FOLLOW, callback, true);

    service.emit(ELiveEvent.USER_FOLLOW, { uname: 'alice' });

    expect(callback).toHaveBeenCalledWith(
      { uname: 'alice' },
      true,
      'custom follow'
    );
  });

  it('drops events blocked by the user and danmaku blacklists', (): void => {
    const runtime = new PluginRuntimeService();
    const listener = vi.fn();
    runtime.createDanmakuApi('alpha').on(listener);
    const blacklist = {
      isDanmakuBlocked: (content: string): boolean => content.includes('bad'),
      isUserBlocked: (name: string): boolean => name === 'spammer'
    };
    const service = new BiliBiliService({} as never, runtime, blacklist);
    const callback = vi.fn();
    service.addService(ELiveEvent.SEND_DANMAKU, callback, true);
    const danmaku: ISendDanmaku = {
      danmu: 'hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    expect(service.emit(ELiveEvent.SEND_DANMAKU, danmaku)).toBe(true);
    expect(callback).toHaveBeenCalledWith(danmaku, false, void 0);
    expect(listener).toHaveBeenCalledWith(danmaku);

    expect(
      service.emit(ELiveEvent.SEND_DANMAKU, { ...danmaku, danmu: 'bad word' })
    ).toBe(false);
    expect(
      service.emit(ELiveEvent.SEND_DANMAKU, { ...danmaku, uname: 'spammer' })
    ).toBe(false);
    expect(service.emit(ELiveEvent.USER_JOIN, { uname: 'spammer' })).toBe(
      false
    );
    expect(callback).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('dispatches keyword listen events for matching danmaku', (): void => {
    const runtime = new PluginRuntimeService();
    const events: Array<{ source: string; event: string; data: unknown }> = [];
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.source === 'keyword') {
        events.push({
          source: event.source,
          event: event.event,
          data: event.data
        });
      }
    });
    const triggers = [
      { keyword: 'Hello', action: 'greet' },
      { keyword: 'BOOM', action: 'explode' }
    ];
    const matcher = {
      match: (content: string): Array<{ keyword: string; action: string }> =>
        triggers.filter(trigger =>
          content.toLowerCase().includes(trigger.keyword.toLowerCase())
        )
    };
    const service = new BiliBiliService({} as never, runtime, void 0, matcher);
    const danmaku: ISendDanmaku = {
      danmu: 'say hello and boom',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    service.emit(ELiveEvent.SEND_DANMAKU, danmaku);

    expect(events).toEqual([
      {
        source: 'keyword',
        event: 'greet',
        data: { keyword: 'Hello', action: 'greet', danmaku }
      },
      {
        source: 'keyword',
        event: 'explode',
        data: { keyword: 'BOOM', action: 'explode', danmaku }
      }
    ]);
  });

  it('does not dispatch keyword events for blacklisted danmaku', (): void => {
    const runtime = new PluginRuntimeService();
    const events: Array<{ source: string; event: string; data: unknown }> = [];
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.source === 'keyword') {
        events.push({
          source: event.source,
          event: event.event,
          data: event.data
        });
      }
    });
    const blacklist = {
      isDanmakuBlocked: (content: string): boolean => content.includes('bad'),
      isUserBlocked: (name: string): boolean => name === 'spammer'
    };
    const matcher = {
      match: (): Array<{ keyword: string; action: string }> => [
        { keyword: 'hello', action: 'greet' }
      ]
    };
    const service = new BiliBiliService(
      {} as never,
      runtime,
      blacklist,
      matcher
    );
    const danmaku: ISendDanmaku = {
      danmu: 'bad hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    expect(service.emit(ELiveEvent.SEND_DANMAKU, danmaku)).toBe(false);
    expect(events).toEqual([]);
  });

  it('dispatches keyword events even when Bilibili listen is cancelled', (): void => {
    const runtime = new PluginRuntimeService();
    const events: Array<{ source: string; event: string; data: unknown }> = [];
    runtime.createInterceptorRegistry('alpha').listen(event => {
      if (event.source === 'keyword') {
        events.push({
          source: event.source,
          event: event.event,
          data: event.data
        });
      }
    });
    runtime.createInterceptorRegistry('beta').listen(event => {
      if (
        event.source === 'bilibili' &&
        event.event === ELiveEvent.SEND_DANMAKU
      ) {
        return { cancel: true, data: '' };
      }
      return void 0;
    });
    const matcher = {
      match: (): Array<{ keyword: string; action: string }> => [
        { keyword: 'hello', action: 'greet' }
      ]
    };
    const service = new BiliBiliService({} as never, runtime, void 0, matcher);
    const danmaku: ISendDanmaku = {
      danmu: 'hello',
      uname: 'alice',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    };

    service.emit(ELiveEvent.SEND_DANMAKU, danmaku);

    expect(events).toEqual([
      {
        source: 'keyword',
        event: 'greet',
        data: { keyword: 'hello', action: 'greet', danmaku }
      }
    ]);
  });
});
