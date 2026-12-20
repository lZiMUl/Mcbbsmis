import type { IConfig } from './IConfig';
import type { ILanguage } from './ILanguage';

export interface IGlobalSettingsCardProps {
  config: IConfig | null;
  languages: ILanguage[];
  languageError: boolean;
  translate: (key: string) => string;
  onUpdateConfig: (patch: Partial<IConfig>) => void;
}
