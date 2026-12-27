import type { IBilibiliConfig } from './IBilibiliConfig';
import type { IFeatureOptions } from './IFeatureOptions';
import type { IXboxConfig } from './IXboxConfig';

export interface IConfig {
  host: string;
  port: number;
  language: string;
  identifier: string;
  options: IFeatureOptions;
  bilibili: IBilibiliConfig;
  xbox: IXboxConfig;
}
