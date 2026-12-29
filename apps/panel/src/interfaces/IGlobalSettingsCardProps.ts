import type { IConfig } from './IConfig';
import type { ILanguage } from './ILanguage';
import type { TTranslate } from '../types/TTranslate';
import type { TUpdateConfig } from '../types/TUpdateConfig';

export interface IGlobalSettingsCardProps {
  config: IConfig | null;
  languages: ILanguage[];
  languageError: boolean;
  translate: TTranslate;
  onUpdateConfig: TUpdateConfig;
}
