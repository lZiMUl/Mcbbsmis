import { afterEach, describe, expect, it, vi } from 'vitest';

import GiftDebouncer from '../src/service/bilibili/giftDebouncer';

describe('GiftDebouncer', (): void => {
  afterEach((): void => {
    vi.useRealTimers();
  });

  it('debounces identical gifts and aggregates their counts', (): void => {
    vi.useFakeTimers();
    const debouncer: GiftDebouncer = new GiftDebouncer();
    const received: Array<{
      uname: string;
      action: string;
      giftName: string;
      num: number;
    }> = [];
    const callback = (data: {
      uname: string;
      action: string;
      giftName: string;
      num: number;
    }): void => {
      received.push(data);
    };

    debouncer.debounce(callback, {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 1
    });
    debouncer.debounce(callback, {
      uname: 'alice',
      action: '投喂',
      giftName: '辣条',
      num: 1
    });

    expect(received).toHaveLength(0);
    vi.advanceTimersByTime(1200);

    expect(received).toEqual([
      {
        uname: 'alice',
        action: '投喂',
        giftName: '辣条',
        num: 2
      }
    ]);
  });

  it('keeps separate timers for different gift keys', (): void => {
    vi.useFakeTimers();
    const debouncer: GiftDebouncer = new GiftDebouncer();
    const received: Array<{
      uname: string;
      action: string;
      giftName: string;
      num: number;
    }> = [];
    const callback = (data: {
      uname: string;
      action: string;
      giftName: string;
      num: number;
    }): void => {
      received.push(data);
    };

    debouncer.debounce(callback, {
      uname: 'bob',
      action: '投喂',
      giftName: '辣条',
      num: 2
    });
    debouncer.debounce(callback, {
      uname: 'bob',
      action: '投喂',
      giftName: '辣条',
      num: 2
    });
    debouncer.debounce(callback, {
      uname: 'carol',
      action: '投喂',
      giftName: '辣条',
      num: 3
    });

    vi.advanceTimersByTime(1200);

    expect(received).toEqual(
      expect.arrayContaining([
        {
          uname: 'bob',
          action: '投喂',
          giftName: '辣条',
          num: 4
        },
        {
          uname: 'carol',
          action: '投喂',
          giftName: '辣条',
          num: 3
        }
      ])
    );
    expect(received).toHaveLength(2);
  });

  it('merges suppression with AND across the window and passes it to the callback', (): void => {
    vi.useFakeTimers();
    const debouncer: GiftDebouncer = new GiftDebouncer();
    const calls: Array<{ uname: string; num: number; suppressed: boolean }> =
      [];
    const callback = (
      data: { uname: string; action: string; giftName: string; num: number },
      suppressed: boolean
    ): void => {
      calls.push({ uname: data.uname, num: data.num, suppressed });
    };
    const gift = { uname: 'alice', action: '投喂', giftName: '辣条', num: 1 };

    debouncer.debounce(callback, gift, true);
    debouncer.debounce(callback, gift, false);
    vi.advanceTimersByTime(1200);
    expect(calls).toEqual([{ uname: 'alice', num: 2, suppressed: false }]);

    calls.length = 0;
    debouncer.debounce(callback, gift, true);
    debouncer.debounce(callback, gift, true);
    vi.advanceTimersByTime(1200);
    expect(calls).toEqual([{ uname: 'alice', num: 2, suppressed: true }]);

    calls.length = 0;
    debouncer.debounce(callback, gift);
    vi.advanceTimersByTime(1200);
    expect(calls).toEqual([{ uname: 'alice', num: 1, suppressed: false }]);
  });

  it('passes the last override in the window and clears it on a later non-override event', (): void => {
    vi.useFakeTimers();
    const debouncer: GiftDebouncer = new GiftDebouncer();
    const calls: Array<{
      num: number;
      suppressed: boolean;
      override?: string;
    }> = [];
    const callback = (
      data: { uname: string; action: string; giftName: string; num: number },
      suppressed: boolean,
      override?: string
    ): void => {
      calls.push({ num: data.num, suppressed, override });
    };
    const gift = { uname: 'alice', action: '投喂', giftName: '辣条', num: 1 };

    debouncer.debounce(callback, gift, true, 'first');
    debouncer.debounce(callback, gift, true, 'second');
    vi.advanceTimersByTime(1200);
    expect(calls).toEqual([{ num: 2, suppressed: true, override: 'second' }]);

    calls.length = 0;
    debouncer.debounce(callback, gift, true, 'first');
    debouncer.debounce(callback, gift, true);
    vi.advanceTimersByTime(1200);
    expect(calls[0].num).toBe(2);
    expect(calls[0].suppressed).toBe(true);
    expect(calls[0].override).toBeUndefined();
  });
});
