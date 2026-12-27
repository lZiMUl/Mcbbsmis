import type { IConfig } from './IConfig';
import type { TToggleFeature } from '../types/TToggleFeature';
import type { TTranslate } from '../types/TTranslate';

export interface IFeatureOptionsCardProps {
  config: IConfig | null;
  translate: TTranslate;
  onToggleFeature: TToggleFeature;
}
