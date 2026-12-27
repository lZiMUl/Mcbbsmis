import { beforeEach, describe, expect, it, vi } from 'vitest';

import UpdateUtils from '../src/utils/update';

const mocks = vi.hoisted(
  (): {
    axios: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
  } => ({
    axios: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    translate: vi.fn((key: string): string => `T(${key})`)
  })
);

vi.mock(
  'axios',
  async (
    importOriginal: () => Promise<typeof import('axios')>
  ): Promise<Record<string, unknown>> => {
    const actual: typeof import('axios') = await importOriginal();
    return {
      ...actual,
      default: mocks.axios
    };
  }
);

vi.mock('../src/config', () => ({
  default: {
    NETWORK_URL: {
      BaseUrl: 'https://projects.lzimul.com',
      UpdatePath: '/mcbbsmis/api/update_info'
    },
    APP_VERSION: '1.6.0',
    LANGUAGE: {
      translate: mocks.translate
    }
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    warn: mocks.warn,
    info: mocks.info,
    error: mocks.error
  }
}));

describe('UpdateUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mocks.translate.mockImplementation((key: string): string => `T(${key})`);
  });

  it('logs a warning and requests the update endpoint when a newer version exists', async (): Promise<void> => {
    mocks.axios.mockResolvedValueOnce({ data: { version: '2.0.0' } });

    await UpdateUtils();

    expect(mocks.axios).toHaveBeenCalledWith({
      baseURL: 'https://projects.lzimul.com',
      url: '/mcbbsmis/api/update_info',
      method: 'GET',
      timeout: 5000
    });
    expect(mocks.warn).toHaveBeenCalledWith('T(#4)');
    expect(mocks.info).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('logs info when the remote version is equal to the local version', async (): Promise<void> => {
    mocks.axios.mockResolvedValueOnce({ data: { version: '1.6.0' } });

    await UpdateUtils();

    expect(mocks.info).toHaveBeenCalledWith('T(#31)');
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('logs info when the remote version is older than the local version', async (): Promise<void> => {
    mocks.axios.mockResolvedValueOnce({ data: { version: '0.9.0' } });

    await UpdateUtils();

    expect(mocks.info).toHaveBeenCalledWith('T(#31)');
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it('treats a newer prerelease as newer than the local release', async (): Promise<void> => {
    mocks.axios.mockResolvedValueOnce({ data: { version: '1.6.1-beta.1' } });

    await UpdateUtils();

    expect(mocks.warn).toHaveBeenCalledWith('T(#4)');
    expect(mocks.info).not.toHaveBeenCalled();
  });

  it('logs an error when the request fails', async (): Promise<void> => {
    mocks.axios.mockRejectedValueOnce(new Error('network down'));

    await UpdateUtils();

    expect(mocks.error).toHaveBeenCalledWith('T(#5)');
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.info).not.toHaveBeenCalled();
  });

  it('logs an error when the remote version is invalid', async (): Promise<void> => {
    mocks.axios.mockResolvedValueOnce({ data: { version: 'not-a-version' } });

    await UpdateUtils();

    expect(mocks.error).toHaveBeenCalledWith('T(#5)');
    expect(mocks.warn).not.toHaveBeenCalled();
    expect(mocks.info).not.toHaveBeenCalled();
  });
});
