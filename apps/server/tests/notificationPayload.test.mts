import { afterEach, describe, expect, it, vi } from 'vitest';

import type { INotificationPayload } from '../src/interfaces/INotificationPayload';
import { createNotificationPayload } from '../src/service/notification/notificationPayload';

describe('createNotificationPayload', (): void => {
  afterEach((): void => {
    vi.useRealTimers();
  });

  it('builds a payload including a timestamp', (): void => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-02T03:04:05.000Z'));

    const payload: INotificationPayload = createNotificationPayload({
      roomId: 123,
      userName: 'alice',
      userId: 456
    });

    expect(payload).toEqual({
      roomId: 123,
      userName: 'alice',
      userId: 456,
      timestamp: new Date('2026-01-02T03:04:05.000Z').getTime()
    });
  });
});
