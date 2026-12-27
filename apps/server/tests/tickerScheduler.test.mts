import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    setInterval: ReturnType<typeof vi.fn>;
    clearInterval: ReturnType<typeof vi.fn>;
  } => ({
    setInterval: vi.fn(),
    clearInterval: vi.fn()
  })
);

vi.mock('node:timers', () => ({
  setInterval: mocks.setInterval,
  clearInterval: mocks.clearInterval
}));

import {
  cancelInterval,
  scheduleInterval
} from '../src/service/ticker/tickerScheduler';

describe('scheduleInterval', (): void => {
  beforeEach((): void => {
    mocks.setInterval.mockReset();
    mocks.clearInterval.mockReset();
  });

  it('converts seconds to milliseconds', (): void => {
    const callback = vi.fn();

    scheduleInterval(callback, 2);

    expect(mocks.setInterval).toHaveBeenCalledTimes(1);
    expect(mocks.setInterval).toHaveBeenCalledWith(callback, 2000);
  });

  it('keeps fractional seconds without rounding', (): void => {
    const callback = vi.fn();

    scheduleInterval(callback, 0.45);

    expect(mocks.setInterval).toHaveBeenCalledWith(callback, 450);
  });

  it('does not invoke the callback itself', (): void => {
    const callback = vi.fn();

    scheduleInterval(callback, 1);

    expect(callback).not.toHaveBeenCalled();
  });

  it('returns the interval handle', (): void => {
    const callback = vi.fn();
    const handle = { id: 'interval-1' };
    mocks.setInterval.mockReturnValueOnce(handle);

    expect(scheduleInterval(callback, 1)).toBe(handle);
  });
});

describe('cancelInterval', (): void => {
  beforeEach((): void => {
    mocks.clearInterval.mockReset();
  });

  it('clears the given interval handle', (): void => {
    const handle = { id: 'interval-2' };

    cancelInterval(handle as never);

    expect(mocks.clearInterval).toHaveBeenCalledTimes(1);
    expect(mocks.clearInterval).toHaveBeenCalledWith(handle);
  });
});
