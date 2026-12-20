import type { IConfig } from './IConfig';
import type { TToggleFeature } from '../types/TToggleFeature';

export interface ICrossPlatformCardProps {
  config: IConfig | null;
  translate: (key: string) => string;
  onToggleFeature: TToggleFeature;
}
