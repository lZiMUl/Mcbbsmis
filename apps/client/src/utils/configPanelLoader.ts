import type { IConfig } from '../interfaces/IConfig';
import type { IConfigPanelLoaderResult } from '../interfaces/IConfigPanelLoaderResult';
import type { TConfigPanelFetch } from '../types/TConfigPanelFetch';
import type { TLocale } from '../types/TLocale';

export async function loadConfigPanel(
  fetchFn: TConfigPanelFetch = fetch,
  signal?: AbortSignal
): Promise<IConfigPanelLoaderResult> {
  const requestInit: RequestInit = signal ? { signal } : {};
  const [localeOutcome, configOutcome]: [
    PromiseSettledResult<Response>,
    PromiseSettledResult<Response>
  ] = await Promise.allSettled([
    fetchFn('/api/locale', requestInit),
    fetchFn('/api/config', requestInit)
  ]);

  const result: IConfigPanelLoaderResult = {
    config: null,
    localeData: null,
    localeLanguage: null,
    configError: null,
    localeError: null
  };

  if (configOutcome.status === 'rejected') {
    result.configError = configOutcome.reason;
  } else if (!configOutcome.value.ok) {
    result.configError = new Error('Failed to fetch config');
  } else {
    try {
      const configData: IConfig = (await configOutcome.value.json()) as IConfig;
      result.config = configData;
    } catch (error: unknown) {
      result.configError = error;
    }
  }

  if (localeOutcome.status === 'rejected') {
    result.localeError = localeOutcome.reason;
  } else if (!localeOutcome.value.ok) {
    result.localeError = new Error('HTTP ' + localeOutcome.value.status);
  } else {
    try {
      const localeData: TLocale = (await localeOutcome.value.json()) as TLocale;
      result.localeData = localeData;
      result.localeLanguage = result.config ? result.config.language : null;
    } catch (error: unknown) {
      result.localeError = error;
    }
  }

  return result;
}
