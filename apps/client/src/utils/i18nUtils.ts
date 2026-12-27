import enUS from '../../lang/en_US.json';
import type { II18nUtils } from '../interfaces/II18nUtils';
import type { TLocale } from '../types/TLocale';

const DEFAULT_LANGUAGE: string = 'en_US';

const FALLBACK_MESSAGES: Record<string, string> = enUS;

let currentLanguage: string = DEFAULT_LANGUAGE;
let activeMessages: Record<string, string> = {};

function translate(key: string): string {
  const active: string | undefined = activeMessages[key];
  if (typeof active === 'string') {
    return active;
  }
  const fallback: string | undefined = FALLBACK_MESSAGES[key];
  if (typeof fallback === 'string') {
    return fallback;
  }
  return key;
}

function applyLanguage(language: string, messages: TLocale): void {
  const nextMessages: Record<string, string> = {};
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value === 'string' && value !== key) {
      nextMessages[key] = value;
    }
  }
  currentLanguage = language;
  activeMessages = nextMessages;
}

function getLanguage(): string {
  return currentLanguage;
}

const I18nUtils: II18nUtils = {
  t: translate,
  applyLanguage,
  getLanguage
};

export default I18nUtils;
