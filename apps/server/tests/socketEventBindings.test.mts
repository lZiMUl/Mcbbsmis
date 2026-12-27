import { EventEmitter } from 'node:events';

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('tiny-bilibili-ws', () => ({
  DANMU_MSG: 'DANMU_MSG',
  KeepLiveWS: class KeepLiveWS {},
  LIKE_INFO_V3_CLICK: 'LIKE_INFO_V3_CLICK',
  ONLINE_RANK_COUNT: 'ONLINE_RANK_COUNT',
  SEND_GIFT: 'SEND_GIFT',
  WATCHED_CHANGE: 'WATCHED_CHANGE'
}));

const mocks = vi.hoisted(() => ({
  warn: vi.fn(),
  error: vi.fn()
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string =>
        key === '#121' ? 'Failed to handle Bilibili event %s' : key
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    info: vi.fn(),
    warn: mocks.warn,
    error: mocks.error,
    debug: vi.fn()
  }
}));

import { ELiveEvent } from '../src/enums/ELiveEvent';
import { bindBiliSocketEvents } from '../src/service/bilibili/socketEventBindings';
import type InteractWordDecoder from '../src/service/bilibili/interactWordDecoder';
import type { KeepLiveWS } from 'tiny-bilibili-ws';

describe('bindBiliSocketEvents', (): void => {
  beforeEach((): void => {
    mocks.warn.mockClear();
    mocks.error.mockClear();
  });

  it('forwards interact word, watched, online, like, danmaku and gift events', (): void => {
    const listeners: Map<string, (payload: unknown) => void> = new Map();
    const socket = {
      addListener: (
        event: string,
        listener: (payload: unknown) => void
      ): void => {
        listeners.set(event, listener);
      }
    } as unknown as KeepLiveWS;
    const emitter: EventEmitter = new EventEmitter();
    const decoder = {
      decode: vi.fn((pb: string): { msgType: string; uname: string } => {
        if (pb === 'join') {
          return { msgType: 'MSG_ENTER_ROOM', uname: 'alice' };
        }
        if (pb === 'follow') {
          return { msgType: 'MSG_FOLLOW', uname: 'bob' };
        }
        if (pb === 'share') {
          return { msgType: 'MSG_SHARE_ROOM', uname: 'carol' };
        }
        return { msgType: 'UNKNOWN', uname: 'dave' };
      })
    } as unknown as InteractWordDecoder;
    const received: Array<{ event: string; data: unknown }> = [];

    for (const event of Object.values(ELiveEvent)) {
      emitter.on(event, (data: unknown): void => {
        received.push({ event, data });
      });
    }

    bindBiliSocketEvents(socket, emitter, decoder);

    listeners.get('msg')?.({
      data: {
        cmd: 'INTERACT_WORD_V2',
        data: { pb: 'join' }
      }
    });
    listeners.get('msg')?.({
      data: {
        cmd: 'INTERACT_WORD_V2',
        data: { pb: 'follow' }
      }
    });
    listeners.get('msg')?.({
      data: {
        cmd: 'INTERACT_WORD_V2',
        data: { pb: 'share' }
      }
    });
    listeners.get('msg')?.({
      data: {
        cmd: 'INTERACT_WORD_V2',
        data: { pb: 'other' }
      }
    });
    listeners.get('WATCHED_CHANGE')?.({ data: { data: { num: 42 } } });
    listeners.get('ONLINE_RANK_COUNT')?.({ data: { data: { count: 7 } } });
    listeners.get('LIKE_INFO_V3_CLICK')?.({
      data: { data: { uname: 'liker', like_text: '点赞' } }
    });
    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'hello', ['', 'talker'], [12, 'medal']] }
    });
    listeners.get('SEND_GIFT')?.({
      data: {
        data: {
          uname: 'gifter',
          action: '投喂',
          giftName: '辣条',
          num: 2
        }
      }
    });

    expect(received).toEqual([
      { event: ELiveEvent.USER_JOIN, data: { uname: 'alice' } },
      { event: ELiveEvent.USER_FOLLOW, data: { uname: 'bob' } },
      { event: ELiveEvent.USER_SHARE, data: { uname: 'carol' } },
      { event: ELiveEvent.VIEW_COUNT, data: { num: 42 } },
      { event: ELiveEvent.ONLINE_COUNT, data: { count: 7 } },
      {
        event: ELiveEvent.USER_LIKE,
        data: { uname: 'liker', like_text: '点赞' }
      },
      {
        event: ELiveEvent.SEND_DANMAKU,
        data: {
          danmu: 'hello',
          uname: 'talker',
          medalStatus: true,
          medalLevel: 12,
          medalName: 'medal'
        }
      },
      {
        event: ELiveEvent.SEND_GIFT,
        data: {
          uname: 'gifter',
          action: '投喂',
          giftName: '辣条',
          num: 2
        }
      }
    ]);
  });

  it('marks danmaku without a medal as not having one', (): void => {
    const listeners: Map<string, (payload: unknown) => void> = new Map();
    const socket = {
      addListener: (
        event: string,
        listener: (payload: unknown) => void
      ): void => {
        listeners.set(event, listener);
      }
    } as unknown as KeepLiveWS;
    const emitter: EventEmitter = new EventEmitter();
    const decoder = { decode: vi.fn() } as unknown as InteractWordDecoder;
    const handler = vi.fn();

    emitter.on(ELiveEvent.SEND_DANMAKU, handler);
    bindBiliSocketEvents(socket, emitter, decoder);
    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'text', ['', 'user'], []] }
    });

    expect(handler).toHaveBeenCalledWith({
      danmu: 'text',
      uname: 'user',
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
  });

  it('handles malformed danmaku payloads without throwing', (): void => {
    const listeners: Map<string, (payload: unknown) => void> = new Map();
    const socket = {
      addListener: (
        event: string,
        listener: (payload: unknown) => void
      ): void => {
        listeners.set(event, listener);
      }
    } as unknown as KeepLiveWS;
    const emitter: EventEmitter = new EventEmitter();
    const decoder = { decode: vi.fn() } as unknown as InteractWordDecoder;
    const handler = vi.fn();

    emitter.on(ELiveEvent.SEND_DANMAKU, handler);
    bindBiliSocketEvents(socket, emitter, decoder);

    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'no-medal', ['', 'user']] }
    });
    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'no-user'] }
    });
    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'medal', ['', 'user'], [7, 'badge']] }
    });
    listeners.get('DANMU_MSG')?.({
      data: { info: [] }
    });
    listeners.get('DANMU_MSG')?.({
      data: {}
    });
    listeners.get('DANMU_MSG')?.({
      data: { info: [0, 'non-array', 'user', 'medal'] }
    });

    expect(handler).toHaveBeenNthCalledWith(1, {
      danmu: 'no-medal',
      uname: 'user',
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
    expect(handler).toHaveBeenNthCalledWith(2, {
      danmu: 'no-user',
      uname: void 0,
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
    expect(handler).toHaveBeenNthCalledWith(3, {
      danmu: 'medal',
      uname: 'user',
      medalStatus: true,
      medalLevel: 7,
      medalName: 'badge'
    });
    expect(handler).toHaveBeenNthCalledWith(4, {
      danmu: void 0,
      uname: void 0,
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
    expect(handler).toHaveBeenNthCalledWith(5, {
      danmu: void 0,
      uname: void 0,
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
    expect(handler).toHaveBeenNthCalledWith(6, {
      danmu: 'non-array',
      uname: void 0,
      medalStatus: false,
      medalLevel: void 0,
      medalName: void 0
    });
  });

  it('ignores malformed event payloads and logs warnings with the event name', (): void => {
    const listeners: Map<string, (payload: unknown) => void> = new Map();
    const socket = {
      addListener: (
        event: string,
        listener: (payload: unknown) => void
      ): void => {
        listeners.set(event, listener);
      }
    } as unknown as KeepLiveWS;
    const emitter: EventEmitter = new EventEmitter();
    const decoder = {
      decode: vi.fn((): never => {
        throw new Error('invalid protobuf');
      })
    } as unknown as InteractWordDecoder;
    const received: string[] = [];

    for (const event of Object.values(ELiveEvent)) {
      emitter.on(event, (): void => {
        received.push(event);
      });
    }

    bindBiliSocketEvents(socket, emitter, decoder);

    const invalidMsgPayloads: unknown[] = [
      void 0,
      null,
      {},
      { data: null },
      { data: { cmd: 'OTHER' } },
      { data: { cmd: 'INTERACT_WORD_V2' } },
      { data: { cmd: 'INTERACT_WORD_V2', data: { pb: 123 } } },
      { data: { cmd: 'INTERACT_WORD_V2', data: { pb: 'not-base64!!!' } } }
    ];
    for (const payload of invalidMsgPayloads) {
      expect((): void => {
        listeners.get('msg')?.(payload);
      }).not.toThrow();
    }

    const invalidPayloadsByEvent: Record<string, unknown[]> = {
      [ELiveEvent.VIEW_COUNT]: [void 0, null, {}, { num: '42' }],
      [ELiveEvent.ONLINE_COUNT]: [void 0, null, {}, { count: null }],
      [ELiveEvent.USER_LIKE]: [
        void 0,
        null,
        {},
        { uname: 1, like_text: '点赞' }
      ],
      [ELiveEvent.SEND_DANMAKU]: [
        void 0,
        null,
        {},
        { data: { info: [0, 42, ['', 'user'], []] } }
      ],
      [ELiveEvent.SEND_GIFT]: [
        void 0,
        null,
        {},
        {
          data: {
            data: {
              uname: 'gifter',
              action: '投喂',
              giftName: '辣条',
              num: '2'
            }
          }
        }
      ]
    };

    for (const [event, payloads] of Object.entries(invalidPayloadsByEvent)) {
      for (const payload of payloads) {
        expect((): void => {
          listeners.get(event)?.(payload);
        }).not.toThrow();
      }
    }

    expect(received).toEqual([]);
    expect(mocks.warn).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Failed to handle Bilibili event msg'
    );
    expect(mocks.error).not.toHaveBeenCalled();
  });
});
