import type { IConfig } from './IConfig';
import type { TToggleFeature } from '../types/TToggleFeature';

export interface IXboxCardProps {
  config: IConfig | null;
  translate: (key: string) => string;
  onUpdateConfig: (patch: Partial<IConfig>) => void;
  onToggleFeature: TToggleFeature;
}
