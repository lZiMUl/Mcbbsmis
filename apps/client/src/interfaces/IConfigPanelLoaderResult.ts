import type { IConfig } from './IConfig';
import type { TLocale } from '../types/TLocale';

export interface IConfigPanelLoaderResult {
  config: IConfig | null;
  localeData: TLocale | null;
  localeLanguage: string | null;
  configError: unknown;
  localeError: unknown;
}
