import type { IConfig } from './IConfig';
import type { TToggleFeature } from '../types/TToggleFeature';
import type { TTranslate } from '../types/TTranslate';
import type { TUpdateConfig } from '../types/TUpdateConfig';

export interface IXboxCardProps {
  config: IConfig | null;
  translate: TTranslate;
  onUpdateConfig: TUpdateConfig;
  onToggleFeature: TToggleFeature;
}
