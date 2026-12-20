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
});
