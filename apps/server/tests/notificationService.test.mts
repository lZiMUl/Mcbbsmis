import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const post = vi.fn();
  const client = { post };
  const createNotificationClient = vi.fn(() => client);
  const createNotificationPayload = vi.fn((info: object) => ({
    ...info,
    timestamp: 111
  }));

  return {
    post,
    client,
    createNotificationClient,
    createNotificationPayload
  };
});

vi.mock('../src/service/notification/notificationClient', () => ({
  createNotificationClient: mocks.createNotificationClient
}));

vi.mock('../src/service/notification/notificationPayload', () => ({
  createNotificationPayload: mocks.createNotificationPayload
}));

import NotificationService from '../src/service/notificationService';

describe('NotificationService', (): void => {
  beforeEach((): void => {
    mocks.post.mockReset();
    mocks.createNotificationClient.mockClear();
    mocks.createNotificationPayload.mockClear();
  });

  it('creates the http client from the base url', (): void => {
    new NotificationService('https://base', '/notify');

    expect(mocks.createNotificationClient).toHaveBeenCalledWith('https://base');
  });

  it('posts the built payload to the configured path', async (): Promise<void> => {
    mocks.post.mockResolvedValue(undefined);
    const service = new NotificationService('https://base', '/notify');
    const info = { roomId: 1, userName: 'alice', userId: 2 };

    await service.notifications(info);

    expect(mocks.createNotificationPayload).toHaveBeenCalledWith(info);
    expect(mocks.post).toHaveBeenCalledWith('/notify', {
      ...info,
      timestamp: 111
    });
  });

  it('propagates post failures', async (): Promise<void> => {
    mocks.post.mockRejectedValue(new Error('boom'));
    const service = new NotificationService('https://base', '/notify');

    await expect(
      service.notifications({ roomId: 1, userName: 'alice', userId: 2 })
    ).rejects.toThrow('boom');
  });
});
