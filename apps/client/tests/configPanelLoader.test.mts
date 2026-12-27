import { describe, expect, it, vi } from 'vitest';

import { loadConfigPanel } from '../src/utils/configPanelLoader';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IConfigPanelLoaderResult } from '../src/interfaces/IConfigPanelLoaderResult';
import type { TConfigPanelFetch } from '../src/types/TConfigPanelFetch';
import type { TLocale } from '../src/types/TLocale';

function createConfig(): IConfig {
  return {
    host: '127.0.0.1',
    port: 8080,
    language: 'zh_CN',
    identifier: 'bot',
    options: {
      join: true,
      follow: true,
      share: true,
      view: true,
      online: true,
      like: true,
      danmaku: true,
      gift: true,
      resourcePack: false,
      geyser: false,
      floodgate: false
    },
    bilibili: {
      roomid: 123,
      userid: 456,
      username: 'bili'
    },
    xbox: {
      username: 'xbox'
    }
  };
}

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
}

describe('loadConfigPanel', (): void => {
  it('should return config and report locale failure when locale rejects', async (): Promise<void> => {
    const config: IConfig = createConfig();
    const fetchFn: TConfigPanelFetch = vi.fn(
      (input: string): Promise<Response> => {
        if (input === '/api/config') {
          return Promise.resolve(jsonResponse(config));
        }
        return Promise.reject(new Error('locale failed'));
      }
    );

    const result: IConfigPanelLoaderResult = await loadConfigPanel(fetchFn);

    expect(result.config).toEqual(config);
    expect(result.configError).toBeNull();
    expect(result.localeData).toBeNull();
    expect(result.localeLanguage).toBeNull();
    expect(result.localeError).toBeInstanceOf(Error);
    expect((result.localeError as Error).message).toBe('locale failed');
    expect(fetchFn).toHaveBeenCalledWith('/api/locale', {});
    expect(fetchFn).toHaveBeenCalledWith('/api/config', {});
  });

  it('should report config failure without throwing when config rejects', async (): Promise<void> => {
    const fetchFn: TConfigPanelFetch = vi.fn(
      (input: string): Promise<Response> => {
        if (input === '/api/config') {
          return Promise.reject(new Error('config failed'));
        }
        return Promise.resolve(jsonResponse({}));
      }
    );

    const result: IConfigPanelLoaderResult = await loadConfigPanel(fetchFn);

    expect(result.config).toBeNull();
    expect(result.configError).toBeInstanceOf(Error);
    expect((result.configError as Error).message).toBe('config failed');
  });

  it('should return locale data with the config language when both succeed', async (): Promise<void> => {
    const config: IConfig = createConfig();
    const localeData: TLocale = { title: '标题' };
    const fetchFn: TConfigPanelFetch = vi.fn(
      (input: string): Promise<Response> => {
        if (input === '/api/config') {
          return Promise.resolve(jsonResponse(config));
        }
        return Promise.resolve(jsonResponse(localeData));
      }
    );

    const result: IConfigPanelLoaderResult = await loadConfigPanel(fetchFn);

    expect(result.config).toEqual(config);
    expect(result.localeData).toEqual(localeData);
    expect(result.localeLanguage).toBe(config.language);
    expect(result.configError).toBeNull();
    expect(result.localeError).toBeNull();
  });
});
