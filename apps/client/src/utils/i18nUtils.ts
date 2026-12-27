import i18next from 'i18next';
import type { i18n, InitOptions, Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';

const DEFAULT_LANGUAGE: string = 'en_US';

const DEFAULT_RESOURCES: Resource = {
  en_US: {
    translation: {
      title: 'Control Panel',
      globalSettings: 'Global Settings',
      host: 'Host',
      port: 'Port',
      language: 'Language',
      identifier: 'Command Identifier',
      listenToEvents: 'Listen Events',
      join: 'Enter',
      follow: 'Follow',
      share: 'Share',
      view: 'Watch',
      online: 'Online',
      like: 'Like',
      danmaku: 'Danmaku',
      gift: 'Gift',
      bilibiliProfile: 'Profile',
      'bili-roomid': 'Room Number',
      'bili-userid': 'User ID',
      'bili-username': 'Username',
      'xbox-username': 'Xbox Username',
      resourcePack: 'Resource Pack Support',
      'cross-platform': 'Cross-Platform',
      geyser: 'Geyser',
      floodgate: 'Floodgate',
      'save-configuration': 'Save Configuration',
      '#100': 'Mcbbsmis client server starting...',
      '#101': 'Mcbbsmis client request error',
      '#102': 'Error loading config',
      '#103': 'Error loading locale',
      '#104': 'Error applying locale',
      '#105': 'Failed to save configuration',
      '#106': 'Error saving configuration'
    }
  }
};

const I18N_OPTIONS: InitOptions = {
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  resources: DEFAULT_RESOURCES,
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
  react: { useSuspense: false }
};

const i18nInstance: i18n = i18next.createInstance();
void i18nInstance.use(initReactI18next).init(I18N_OPTIONS);

export default i18nInstance;
