import type { IConfig } from './IConfig';
import type { TTranslate } from '../types/TTranslate';
import type { TUpdateConfig } from '../types/TUpdateConfig';

export interface IBilibiliProfileCardProps {
  config: IConfig | null;
  translate: TTranslate;
  onUpdateConfig: TUpdateConfig;
}
