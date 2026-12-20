import type { IConfig } from './IConfig';
import type { TToggleFeature } from '../types/TToggleFeature';

export interface IFeatureOptionsCardProps {
  config: IConfig | null;
  translate: (key: string) => string;
  onToggleFeature: TToggleFeature;
}
