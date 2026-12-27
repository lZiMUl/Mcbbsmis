import type { TLocale } from '../types/TLocale';

export interface II18nUtils {
  translate(key: string): string;
  applyLanguage(language: string, messages: TLocale): void;
  getLanguage(): string;
}
