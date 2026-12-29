import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { create: ReturnType<typeof vi.fn> } => ({
  create: vi.fn()
}));

vi.mock('axios', () => ({
  default: {
    create: mocks.create
  }
}));

import { createNotificationClient } from '../src/service/notification/notificationClient';

describe('createNotificationClient', (): void => {
  it('creates an axios client with base URL and timeout', (): void => {
    const instance: { post: ReturnType<typeof vi.fn> } = {
      post: vi.fn()
    };
    mocks.create.mockReturnValue(instance);

    const client: unknown = createNotificationClient('https://example.com');

    expect(mocks.create).toHaveBeenCalledWith({
      baseURL: 'https://example.com',
      timeout: 5000
    });
    expect(client).toBe(instance);
  });
});
