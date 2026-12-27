import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getBuvid } from '../src/tools/getBuvid';

const mocks = vi.hoisted(
  (): {
    request: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
  } => ({
    request: vi.fn(),
    warn: vi.fn()
  })
);

vi.mock('axios', () => ({
  default: {
    request: mocks.request
  }
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string =>
        key === '#113' ? 'Failed to fetch buvid' : key
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    warn: mocks.warn
  }
}));

describe('getBuvid', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
  });

  it('returns the buvid from the BiliBili response', async (): Promise<void> => {
    mocks.request.mockResolvedValueOnce({
      data: {
        code: 0,
        data: {
          buvid: 'BV-123456'
        }
      }
    });

    await expect(getBuvid()).resolves.toBe('BV-123456');

    expect(mocks.request).toHaveBeenCalledWith({
      url: 'https://api.bilibili.com/x/web-frontend/getbuvid',
      method: 'GET',
      timeout: 5000
    });
    expect(mocks.warn).not.toHaveBeenCalled();
  });

  it('returns an empty string when the buvid is missing', async (): Promise<void> => {
    mocks.request.mockResolvedValueOnce({
      data: {
        code: 0,
        data: {}
      }
    });

    await expect(getBuvid()).resolves.toBe('');

    mocks.request.mockResolvedValueOnce({
      data: {
        code: 0,
        data: {
          buvid: null
        }
      }
    });

    await expect(getBuvid()).resolves.toBe('');
    expect(mocks.warn).not.toHaveBeenCalled();
  });

  it('logs a warning and returns an empty string when the request fails', async (): Promise<void> => {
    const error: Error = new Error('network down');
    mocks.request.mockRejectedValueOnce(error);

    await expect(getBuvid()).resolves.toBe('');

    expect(mocks.warn).toHaveBeenCalledWith(
      { err: error },
      'Failed to fetch buvid'
    );
  });
});
