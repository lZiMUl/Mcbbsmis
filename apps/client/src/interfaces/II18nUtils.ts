import type { TLocale } from '../types/TLocale';

export interface II18nUtils {
  t(key: string): string;
  applyLanguage(language: string, messages: TLocale): void;
  getLanguage(): string;
}
