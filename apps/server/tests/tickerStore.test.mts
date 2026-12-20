import { describe, expect, it } from 'vitest';

import TickerStore from '../src/service/ticker/tickerStore';

describe('TickerStore', (): void => {
  it('returns null for a missing key', (): void => {
    const store: TickerStore<string> = new TickerStore<string>();

    expect(store.get('missing')).toBeNull();
  });

  it('stores and returns values by key', (): void => {
    const store: TickerStore<string | number> = new TickerStore<
      string | number
    >();

    store.set('name', 'alice');
    store.set('count', 3);

    expect(store.get<string>('name')).toBe('alice');
    expect(store.get<number>('count')).toBe(3);
  });

  it('overwrites an existing value', (): void => {
    const store: TickerStore<string> = new TickerStore<string>();

    store.set('name', 'alice');
    store.set('name', 'bob');

    expect(store.get('name')).toBe('bob');
  });

  it('preserves falsy values', (): void => {
    const store: TickerStore<number | string> = new TickerStore<
      number | string
    >();

    store.set('zero', 0);
    store.set('empty', '');

    expect(store.get<number>('zero')).toBe(0);
    expect(store.get<string>('empty')).toBe('');
  });

  it('keeps keys independent', (): void => {
    const store: TickerStore<string> = new TickerStore<string>();

    store.set('a', 'one');
    store.set('b', 'two');

    expect(store.get('a')).toBe('one');
    expect(store.get('b')).toBe('two');
  });
});
