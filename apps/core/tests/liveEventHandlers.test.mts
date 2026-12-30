import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const hideUserJoin = vi.fn();
  const debounce = vi.fn(() => hideUserJoin);

  return {
    hideUserJoin,
    debounce,
    translate: vi.fn((key: string): string => {
      if (key === '159') {
        return 'Failed to handle live event %s';
      }
      if (key === '160') {
        return 'Ignoring invalid live event %s';
      }
      if (key === '166') {
        return '[%s]: %s';
      }
      if (key === '167') {
        return '[%s%s]: %s';
      }
      if (key === '168') {
        return '[%s]: %s %s * %s';
      }
      return `translate:${key}`;
    }),
    getNameByCode: vi.fn((code: string): string => `emoji:${code}`),
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn()
  };
});

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    },
    EMOJIS: {
      getCodeByName: mocks.getNameByCode
    }
  }
}));

vi.mock('../src/utils/base', () => ({
  default: {
    debounce: mocks.debounce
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

import { ELiveEvent } from '../src/enums/ELiveEvent';
import type { ILiveEventContext } from '../src/interfaces/ILiveEventContext';
import type { ILiveEventMessages } from '../src/interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../src/interfaces/IListenEventOptions';
import { registerLiveEventHandlers } from '../src/service/websocket/liveEventHandlers';

const messages: ILiveEventMessages = {
  loading: 'loading',
  join: 'join %s',
  follow: 'follow',
  share: 'share',
  view: 'view',
  online: 'online',
  like: 'like'
};

interface ISetupOptions {
  status?: Partial<IListenEventOptions>;
  resourcePack?: boolean;
  minecraft?: boolean;
}

let registered: Map<
  string,
  (data: unknown, suppressed?: boolean, override?: string) => void
>;
let biliBiliService: {
  addService: ReturnType<typeof vi.fn>;
  giftDebounce: ReturnType<typeof vi.fn>;
};
let tickerService: {
  setData: ReturnType<typeof vi.fn>;
  getData: ReturnType<typeof vi.fn>;
  setOverride: ReturnType<typeof vi.fn>;
  getOverride: ReturnType<typeof vi.fn>;
};
let minecraft: { sendMessage: ReturnType<typeof vi.fn> };

function setup(options: ISetupOptions = {}): void {
  registered = new Map<
    string,
    (data: unknown, suppressed?: boolean, override?: string) => void
  >();
  biliBiliService = {
    addService: vi.fn(
      (
        event: string,
        callback: (
          data: unknown,
          suppressed?: boolean,
          override?: string
        ) => void,
        status: boolean
      ): void => {
        if (status) {
          registered.set(event, callback);
        }
      }
    ),
    giftDebounce: vi.fn()
  };
  tickerService = {
    setData: vi.fn(),
    getData: vi.fn(),
    setOverride: vi.fn(),
    getOverride: vi.fn()
  };
  minecraft = { sendMessage: vi.fn() };

  const status: IListenEventOptions = {
    join: true,
    follow: true,
    share: true,
    view: true,
    online: true,
    like: true,
    danmaku: true,
    gift: true,
    ...options.status
  };

  const context = {
    biliBiliService,
    getMinecraft: vi.fn(() =>
      options.minecraft === false ? void 0 : minecraft
    ),
    tickerService,
    messages,
    status,
    resourcePack: options.resourcePack ?? false
  } as unknown as ILiveEventContext;

  registerLiveEventHandlers(context);
}

function handler(
  event: ELiveEvent
): (data: unknown, suppressed?: boolean, override?: string) => void {
  const callback = registered.get(event);
  if (!callback) {
    throw new Error(`Missing handler for ${event}`);
  }
  return callback;
}

describe('registerLiveEventHandlers', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    setup();
  });

  it('registers every event with its enabled status', (): void => {
    expect(biliBiliService.addService).toHaveBeenCalledTimes(8);
    expect(
      biliBiliService.addService.mock.calls.map(([event]) => event)
    ).toEqual([
      ELiveEvent.USER_JOIN,
      ELiveEvent.USER_FOLLOW,
      ELiveEvent.USER_SHARE,
      ELiveEvent.VIEW_COUNT,
      ELiveEvent.ONLINE_COUNT,
      ELiveEvent.USER_LIKE,
      ELiveEvent.SEND_DANMAKU,
      ELiveEvent.SEND_GIFT
    ]);
    expect(
      biliBiliService.addService.mock.calls.every(
        ([, , status]) => status === true
      )
    ).toBe(true);
    expect(mocks.debounce).toHaveBeenCalledTimes(1);
    expect(mocks.debounce).toHaveBeenCalledWith(expect.any(Function), 10);
  });

  it('does not register handlers whose option is disabled', (): void => {
    vi.clearAllMocks();
    setup({ status: { join: false, gift: false } });

    expect(registered.has(ELiveEvent.USER_JOIN)).toBe(false);
    expect(registered.has(ELiveEvent.SEND_GIFT)).toBe(false);
    expect(biliBiliService.addService.mock.calls[0][2]).toBe(false);
  });

  it('tracks the last joining user and schedules hiding it', (): void => {
    handler(ELiveEvent.USER_JOIN)({ uname: 'alice' });

    expect(mocks.info).toHaveBeenCalledWith('join [alice]');
    expect(tickerService.setData).toHaveBeenCalledWith(
      ELiveEvent.USER_JOIN,
      'alice'
    );
    expect(mocks.hideUserJoin).toHaveBeenCalledWith(null);
  });

  it('forwards follow, share and like events to minecraft', (): void => {
    handler(ELiveEvent.USER_FOLLOW)({ uname: 'alice' });
    handler(ELiveEvent.USER_SHARE)({ uname: 'alice' });
    handler(ELiveEvent.USER_LIKE)({ uname: 'alice' });

    expect(mocks.info).toHaveBeenCalledWith('[alice]: follow');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: share');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: like');
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(
      1,
      '§9Follow §b[§calice§b]§d: §gfollow'
    );
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(
      2,
      '§9Share §b[§calice§b]§d: §vshare'
    );
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(
      3,
      '§9Like §b[§calice§b]§d: §5like'
    );
  });

  it('stores the view and online counts', (): void => {
    handler(ELiveEvent.VIEW_COUNT)({ num: 99 });
    handler(ELiveEvent.ONLINE_COUNT)({ count: 5 });

    expect(tickerService.setData).toHaveBeenCalledWith(
      ELiveEvent.VIEW_COUNT,
      99
    );
    expect(tickerService.setData).toHaveBeenCalledWith(
      ELiveEvent.ONLINE_COUNT,
      5
    );
  });

  it('renders danmaku without emoji replacement when the resource pack is off', (): void => {
    vi.clearAllMocks();
    setup({ resourcePack: false });

    handler(ELiveEvent.SEND_DANMAKU)({
      uname: 'alice',
      danmu: 'hello',
      medalStatus: false,
      medalLevel: 0,
      medalName: ''
    });

    expect(mocks.getNameByCode).not.toHaveBeenCalled();
    expect(mocks.info).toHaveBeenCalledWith('[alice]: hello');
    expect(minecraft.sendMessage).toHaveBeenCalledWith(
      '§9Danmaku §b[§calice§b]§d: §bhello'
    );
  });

  it('renders danmaku with medal and emoji replacement when enabled', (): void => {
    vi.clearAllMocks();
    setup({ resourcePack: true });

    handler(ELiveEvent.SEND_DANMAKU)({
      uname: 'alice',
      danmu: 'hi [smile] bye',
      medalStatus: true,
      medalLevel: 3,
      medalName: '粉丝'
    });

    expect(mocks.getNameByCode).toHaveBeenCalledWith('[smile]');
    expect(mocks.info).toHaveBeenCalledWith('[(粉丝 3) alice]: hi [smile] bye');
    expect(minecraft.sendMessage).toHaveBeenCalledWith(
      '§9Danmaku §b[§6(粉丝 3) §calice§b]§d: §bhi emoji:[smile] bye'
    );
  });

  it('delegates gifts to the debouncer and renders the debounced gift', (): void => {
    const gift = {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 3
    };

    handler(ELiveEvent.SEND_GIFT)(gift);

    expect(biliBiliService.giftDebounce).toHaveBeenCalledTimes(1);
    const [debounced, data, suppressed, override] =
      biliBiliService.giftDebounce.mock.calls[0];
    expect(data).toEqual(gift);
    expect(suppressed).toBe(false);
    expect(override).toBeUndefined();

    (debounced as (value: unknown, flag: boolean, custom?: string) => void)(
      data,
      suppressed as boolean,
      override as string | undefined
    );

    expect(mocks.info).toHaveBeenCalledWith('[alice]: 投喂 辣条 * 3');
    expect(minecraft.sendMessage).toHaveBeenCalledWith(
      '§9Gift §b[§calice§b]§d: §6投喂 §b辣条 §6* §a3'
    );
  });

  it('logs but does not send to minecraft when an event is suppressed', (): void => {
    const gift = {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 3
    };

    handler(ELiveEvent.USER_FOLLOW)({ uname: 'alice' }, true);
    handler(ELiveEvent.USER_SHARE)({ uname: 'alice' }, true);
    handler(ELiveEvent.USER_LIKE)({ uname: 'alice' }, true);
    handler(ELiveEvent.SEND_DANMAKU)(
      {
        uname: 'alice',
        danmu: 'hello',
        medalStatus: false,
        medalLevel: 0,
        medalName: ''
      },
      true
    );
    handler(ELiveEvent.SEND_GIFT)(gift, true);

    const [debounced, data, suppressed, override] =
      biliBiliService.giftDebounce.mock.calls[0];
    expect(suppressed).toBe(true);
    expect(override).toBeUndefined();
    (debounced as (value: unknown, flag: boolean, custom?: string) => void)(
      data,
      suppressed as boolean,
      override as string | undefined
    );

    expect(mocks.info).toHaveBeenCalledWith('[alice]: follow');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: share');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: like');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: hello');
    expect(mocks.info).toHaveBeenCalledWith('[alice]: 投喂 辣条 * 3');
    expect(minecraft.sendMessage).not.toHaveBeenCalled();
  });

  it('sends the override string instead of the default chat output', (): void => {
    handler(ELiveEvent.USER_FOLLOW)(
      { uname: 'alice' },
      true,
      'follow override'
    );
    handler(ELiveEvent.USER_SHARE)({ uname: 'alice' }, true, 'share override');
    handler(ELiveEvent.USER_LIKE)({ uname: 'alice' }, true, 'like override');
    handler(ELiveEvent.SEND_DANMAKU)(
      {
        uname: 'alice',
        danmu: 'hello',
        medalStatus: false,
        medalLevel: 0,
        medalName: ''
      },
      true,
      'danmaku override'
    );

    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(1, 'follow override');
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(2, 'share override');
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(3, 'like override');
    expect(minecraft.sendMessage).toHaveBeenNthCalledWith(
      4,
      'danmaku override'
    );
  });

  it('sends the gift override string from the debounced callback', (): void => {
    const gift = {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 3
    };

    handler(ELiveEvent.SEND_GIFT)(gift, true, 'gift override');

    const [debounced, data, suppressed, override] =
      biliBiliService.giftDebounce.mock.calls[0];
    expect(suppressed).toBe(true);
    expect(override).toBe('gift override');
    (debounced as (value: unknown, flag: boolean, custom?: string) => void)(
      data,
      suppressed as boolean,
      override as string | undefined
    );

    expect(mocks.info).toHaveBeenCalledWith('[alice]: 投喂 辣条 * 3');
    expect(minecraft.sendMessage).toHaveBeenCalledWith('gift override');
  });

  it('logs but skips action bar updates for suppressed join, view and online events', (): void => {
    handler(ELiveEvent.USER_JOIN)({ uname: 'alice' }, true);
    handler(ELiveEvent.VIEW_COUNT)({ num: 99 }, true);
    handler(ELiveEvent.ONLINE_COUNT)({ count: 5 }, true);

    expect(mocks.info).toHaveBeenCalledWith('join [alice]');
    expect(tickerService.setData).not.toHaveBeenCalled();
    expect(tickerService.setOverride).not.toHaveBeenCalled();
    expect(mocks.hideUserJoin).not.toHaveBeenCalled();
  });

  it('sets action bar overrides for join, view and online events', (): void => {
    handler(ELiveEvent.USER_JOIN)({ uname: 'alice' }, true, 'join override');
    handler(ELiveEvent.VIEW_COUNT)({ num: 99 }, true, 'view override');
    handler(ELiveEvent.ONLINE_COUNT)({ count: 5 }, true, 'online override');

    expect(mocks.info).toHaveBeenCalledWith('join [alice]');
    expect(tickerService.setOverride).toHaveBeenCalledWith(
      ELiveEvent.USER_JOIN,
      'join override'
    );
    expect(tickerService.setOverride).toHaveBeenCalledWith(
      ELiveEvent.VIEW_COUNT,
      'view override'
    );
    expect(tickerService.setOverride).toHaveBeenCalledWith(
      ELiveEvent.ONLINE_COUNT,
      'online override'
    );
    expect(tickerService.setData).not.toHaveBeenCalled();
    expect(mocks.hideUserJoin).toHaveBeenCalledWith(null);
  });

  it('tolerates a missing minecraft connection', (): void => {
    vi.clearAllMocks();
    setup({ minecraft: false });

    expect((): void => {
      handler(ELiveEvent.USER_FOLLOW)({ uname: 'alice' });
      handler(ELiveEvent.USER_SHARE)({ uname: 'alice' });
      handler(ELiveEvent.USER_LIKE)({ uname: 'alice' });
      handler(ELiveEvent.SEND_DANMAKU)({
        uname: 'alice',
        danmu: 'hello',
        medalStatus: false,
        medalLevel: 0,
        medalName: ''
      });
    }).not.toThrow();
  });

  it('ignores malformed live event payloads and logs warnings', (): void => {
    vi.clearAllMocks();
    setup({ resourcePack: true });

    const invalidPayloadsByEvent: Record<string, unknown[]> = {
      [ELiveEvent.USER_JOIN]: [void 0, null, 'bad', {}, { uname: 123 }],
      [ELiveEvent.USER_FOLLOW]: [void 0, null, {}, { uname: 123 }],
      [ELiveEvent.USER_SHARE]: [void 0, null, {}, { uname: 123 }],
      [ELiveEvent.VIEW_COUNT]: [void 0, null, {}, { num: 'many' }],
      [ELiveEvent.ONLINE_COUNT]: [void 0, null, {}, { count: null }],
      [ELiveEvent.USER_LIKE]: [void 0, null, {}, { uname: 123 }],
      [ELiveEvent.SEND_DANMAKU]: [
        void 0,
        null,
        {},
        { uname: 'alice', danmu: 42, medalStatus: false },
        { uname: 'alice', danmu: 'hi', medalStatus: 'yes' }
      ],
      [ELiveEvent.SEND_GIFT]: [
        void 0,
        null,
        {},
        { uname: 'alice', action: 1, giftName: 'x', num: 2 }
      ]
    };

    for (const [event, payloads] of Object.entries(invalidPayloadsByEvent)) {
      for (const payload of payloads) {
        expect((): void => {
          handler(event)(payload);
        }).not.toThrow();
      }
    }

    expect(tickerService.setData).not.toHaveBeenCalled();
    expect(minecraft.sendMessage).not.toHaveBeenCalled();
    expect(biliBiliService.giftDebounce).not.toHaveBeenCalled();
    expect(mocks.hideUserJoin).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalled();
    expect(mocks.warn.mock.calls[0][0]).toContain(
      'Ignoring invalid live event'
    );
    expect(mocks.error).not.toHaveBeenCalled();
  });
});
