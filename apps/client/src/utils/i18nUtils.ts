import i18next from 'i18next';
import type { i18n, InitOptions } from 'i18next';
import { initReactI18next } from 'react-i18next';

const DEFAULT_LANGUAGE: string = 'en_US';

const I18N_OPTIONS: InitOptions = {
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  resources: {},
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
  react: { useSuspense: false }
};

const i18nInstance: i18n = i18next.createInstance();
void i18nInstance.use(initReactI18next).init(I18N_OPTIONS);

export default i18nInstance;
