import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  scheduleInterval: vi.fn(),
  cancelInterval: vi.fn()
}));

vi.mock('../src/service/ticker/tickerScheduler', () => ({
  scheduleInterval: mocks.scheduleInterval,
  cancelInterval: mocks.cancelInterval
}));

import TickerService from '../src/service/tickerService';

describe('TickerService', (): void => {
  const handle = { id: 'ticker-handle' };

  beforeEach((): void => {
    mocks.scheduleInterval.mockReset();
    mocks.scheduleInterval.mockReturnValue(handle);
    mocks.cancelInterval.mockReset();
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

  it('does not schedule a second timer while one is running', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();
    const otherCallback = vi.fn();

    service.tick(callback);
    service.tick(otherCallback);

    expect(mocks.scheduleInterval).toHaveBeenCalledTimes(1);
    expect(mocks.scheduleInterval).toHaveBeenCalledWith(callback, 1);
  });

  it('cancels the active timer when stopped', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();

    service.tick(callback);
    service.stop();

    expect(mocks.cancelInterval).toHaveBeenCalledTimes(1);
    expect(mocks.cancelInterval).toHaveBeenCalledWith(handle);
  });

  it('does nothing when stopped without an active timer', (): void => {
    const service = new TickerService<string>();

    service.stop();

    expect(mocks.cancelInterval).not.toHaveBeenCalled();
  });

  it('can schedule a new timer after stopping', (): void => {
    const service = new TickerService<string>();
    const callback = vi.fn();
    const nextCallback = vi.fn();

    service.tick(callback);
    service.stop();
    service.tick(nextCallback);

    expect(mocks.scheduleInterval).toHaveBeenCalledTimes(2);
    expect(mocks.scheduleInterval).toHaveBeenLastCalledWith(nextCallback, 1);
  });

  it('stores, reads and clears overrides without touching data', (): void => {
    const service = new TickerService<string>();
    service.setData('join', 'alice');

    expect(service.getOverride('join')).toBeNull();

    service.setOverride('join', 'custom');

    expect(service.getOverride('join')).toBe('custom');
    expect(service.getData<string>('join')).toBe('alice');

    service.clearOverride('join');

    expect(service.getOverride('join')).toBeNull();
    expect(service.getData<string>('join')).toBe('alice');
  });

  it('clears an override when data is set', (): void => {
    const service = new TickerService<string>();
    service.setOverride('join', 'custom');
    service.setData('join', 'alice');

    expect(service.getOverride('join')).toBeNull();
    expect(service.getData<string>('join')).toBe('alice');
  });
});
