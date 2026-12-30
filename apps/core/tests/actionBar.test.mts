import { describe, expect, it, vi } from 'vitest';

import { ELiveEvent } from '../src/enums/ELiveEvent';
import type { ILiveEventMessages } from '../src/interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../src/interfaces/IListenEventOptions';
import { buildActionBar } from '../src/service/websocket/actionBar';
import type TickerService from '../src/service/tickerService';

const messages: ILiveEventMessages = {
  loading: 'loading',
  join: '欢迎 %s',
  follow: '关注',
  share: '分享',
  view: '观看',
  online: '在线',
  like: '点赞'
};

function createStatus(
  overrides: Partial<IListenEventOptions> = {}
): IListenEventOptions {
  return {
    join: false,
    follow: false,
    share: false,
    view: false,
    online: false,
    like: false,
    danmaku: false,
    gift: false,
    ...overrides
  };
}

function createTicker(
  values: Record<string, string | number | null> = {},
  overrides: Record<string, string> = {}
): TickerService<string | number | null> {
  return {
    getData: vi.fn((key: string): string | number | null =>
      key in values ? values[key] : null
    ),
    getOverride: vi.fn((key: string): string | null =>
      key in overrides ? overrides[key] : null
    )
  } as unknown as TickerService<string | number | null>;
}

describe('buildActionBar', (): void => {
  it('returns an empty array when nothing is enabled', (): void => {
    expect(buildActionBar(createTicker(), messages, createStatus())).toEqual(
      []
    );
  });

  it('adds the join entry when a user is cached', (): void => {
    const ticker = createTicker({ [ELiveEvent.USER_JOIN]: 'Alice' });

    expect(
      buildActionBar(ticker, messages, createStatus({ join: true }))
    ).toEqual(['§f欢迎 §b[§cAlice§b]§f']);
  });

  it('omits the join entry when no user is cached', (): void => {
    expect(
      buildActionBar(createTicker(), messages, createStatus({ join: true }))
    ).toEqual([]);
  });

  it('omits the join entry when the option is disabled', (): void => {
    const ticker = createTicker({ [ELiveEvent.USER_JOIN]: 'Alice' });

    expect(buildActionBar(ticker, messages, createStatus())).toEqual([]);
  });

  it('renders the view count', (): void => {
    const ticker = createTicker({ [ELiveEvent.VIEW_COUNT]: 42 });

    expect(
      buildActionBar(ticker, messages, createStatus({ view: true }))
    ).toEqual(['§f观看§d: §b[§f42§b]']);
  });

  it('falls back to the loading message when the view count is zero', (): void => {
    const ticker = createTicker({ [ELiveEvent.VIEW_COUNT]: 0 });

    expect(
      buildActionBar(ticker, messages, createStatus({ view: true }))
    ).toEqual(['§f观看§d: §b[§floading§b]']);
  });

  it('renders the online count', (): void => {
    const ticker = createTicker({ [ELiveEvent.ONLINE_COUNT]: 8 });

    expect(
      buildActionBar(ticker, messages, createStatus({ online: true }))
    ).toEqual(['§f在线§d: §b[§f8§b]']);
  });

  it('falls back to the loading message when the online count is missing', (): void => {
    expect(
      buildActionBar(createTicker(), messages, createStatus({ online: true }))
    ).toEqual(['§f在线§d: §b[§floading§b]']);
  });

  it('keeps join, view and online order', (): void => {
    const ticker = createTicker({
      [ELiveEvent.USER_JOIN]: 'Bob',
      [ELiveEvent.VIEW_COUNT]: 5,
      [ELiveEvent.ONLINE_COUNT]: 8
    });

    expect(
      buildActionBar(
        ticker,
        messages,
        createStatus({ join: true, view: true, online: true })
      )
    ).toEqual([
      '§f欢迎 §b[§cBob§b]§f',
      '§f观看§d: §b[§f5§b]',
      '§f在线§d: §b[§f8§b]'
    ]);
  });

  it('renders override entries for join, view and online', (): void => {
    const ticker = createTicker(
      {
        [ELiveEvent.USER_JOIN]: 'Bob',
        [ELiveEvent.VIEW_COUNT]: 5,
        [ELiveEvent.ONLINE_COUNT]: 8
      },
      {
        [ELiveEvent.USER_JOIN]: 'join override',
        [ELiveEvent.VIEW_COUNT]: 'view override',
        [ELiveEvent.ONLINE_COUNT]: 'online override'
      }
    );

    expect(
      buildActionBar(
        ticker,
        messages,
        createStatus({ join: true, view: true, online: true })
      )
    ).toEqual(['join override', 'view override', 'online override']);
  });

  it('renders the join override without a cached user', (): void => {
    const ticker = createTicker(
      {},
      {
        [ELiveEvent.USER_JOIN]: 'join override'
      }
    );

    expect(
      buildActionBar(ticker, messages, createStatus({ join: true }))
    ).toEqual(['join override']);
  });

  it('omits overridden entries when the option is disabled', (): void => {
    const ticker = createTicker(
      {},
      {
        [ELiveEvent.USER_JOIN]: 'join override',
        [ELiveEvent.VIEW_COUNT]: 'view override',
        [ELiveEvent.ONLINE_COUNT]: 'online override'
      }
    );

    expect(buildActionBar(ticker, messages, createStatus())).toEqual([]);
  });
});
