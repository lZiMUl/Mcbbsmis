import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  scheduleInterval: vi.fn()
}));

vi.mock('../src/service/ticker/tickerScheduler', () => ({
  scheduleInterval: mocks.scheduleInterval
}));

import TickerService from '../src/service/tickerService';

describe('TickerService', (): void => {
  beforeEach((): void => {
    mocks.scheduleInterval.mockReset();
  });

  it('returns null for unknown keys', (): void => {
    const service = new TickerService<string>();

    expect(service.getData('missing')).toBeNull();
  });

  it('stores and reads values', (): void => {
    const service = new TickerService<string | number>();

    service.setData('name', 'alice');
    service.setData('count', 3);

    expect(service.getData<string>('name')).toBe('alice');
    expect(service.getData<number>('count')).toBe(3);
  });

  it('preserves falsy values', (): void => {
    const service = new TickerService<number>();

    service.setData('zero', 0);

    expect(service.getData('zero')).toBe(0);
  });

  it('overwrites values', (): void => {
    const service = new TickerService<string>();

    service.setData('name', 'alice');
    service.setData('name', 'bob');

    expect(service.getData('name')).toBe('bob');
  });

  it('schedules ticks every second by default', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();

    service.tick(callback);

    expect(mocks.scheduleInterval).toHaveBeenCalledWith(callback, 1);
  });

  it('forwards a custom interval', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();

    service.tick(callback, 0.45);

    expect(mocks.scheduleInterval).toHaveBeenCalledWith(callback, 0.45);
  });

  it('does not invoke the callback immediately', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();

    service.tick(callback);

    expect(callback).not.toHaveBeenCalled();
  });
});
