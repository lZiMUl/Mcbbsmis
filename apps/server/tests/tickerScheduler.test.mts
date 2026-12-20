import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { setInterval: ReturnType<typeof vi.fn> } => ({
  setInterval: vi.fn()
}));

vi.mock('node:timers', () => ({
  setInterval: mocks.setInterval
}));

import { scheduleInterval } from '../src/service/ticker/tickerScheduler';

describe('scheduleInterval', (): void => {
  beforeEach((): void => {
    mocks.setInterval.mockReset();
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

    expect(scheduleInterval(callback, 1)).toBeUndefined();
    expect(callback).not.toHaveBeenCalled();
  });
});
