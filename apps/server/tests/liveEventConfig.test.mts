import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  translate: vi.fn((key: string): string => `translate:${key}`),
  get: vi.fn((root: string, key: string): string => `${root}.${key}`)
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    },
    get: mocks.get
  }
}));

import {
  createLiveEventMessages,
  createListenEventOptions
} from '../src/service/websocket/liveEventConfig';

describe('liveEventConfig', (): void => {
  beforeEach((): void => {
    mocks.translate.mockClear();
    mocks.get.mockClear();
  });

  it('translates every live event message key', (): void => {
    expect(createLiveEventMessages()).toEqual({
      loading: 'translate:#24',
      join: 'translate:#27',
      follow: 'translate:#28',
      share: 'translate:#29',
      view: 'translate:#25',
      online: 'translate:#26',
      like: 'translate:#30'
    });

    expect(mocks.translate.mock.calls.map(([key]) => key)).toEqual([
      '#24',
      '#27',
      '#28',
      '#29',
      '#25',
      '#26',
      '#30'
    ]);
  });

  it('reads every option flag from the options section', (): void => {
    expect(createListenEventOptions()).toEqual({
      join: 'options.join',
      follow: 'options.follow',
      share: 'options.share',
      view: 'options.view',
      online: 'options.online',
      like: 'options.like',
      danmaku: 'options.danmaku',
      gift: 'options.gift'
    });

    expect(mocks.get.mock.calls).toEqual([
      ['options', 'join'],
      ['options', 'follow'],
      ['options', 'share'],
      ['options', 'view'],
      ['options', 'online'],
      ['options', 'like'],
      ['options', 'danmaku'],
      ['options', 'gift']
    ]);
  });
});
