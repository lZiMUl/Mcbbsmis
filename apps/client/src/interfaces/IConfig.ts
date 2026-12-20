import type { IFeatureOptions } from './IFeatureOptions';

export interface IConfig {
  host: string;
  port: number;
  language: string;
  identifier: string;
  options: IFeatureOptions;
  bilibili: {
    roomid: number;
    username: string;
  };
  xbox: {
    username: string;
  };
}
