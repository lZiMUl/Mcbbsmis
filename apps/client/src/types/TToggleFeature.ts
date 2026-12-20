import type { IConfig } from '../interfaces/IConfig';

export type TToggleFeature = (
  feature: keyof IConfig['options'],
  checked: boolean
) => void;
