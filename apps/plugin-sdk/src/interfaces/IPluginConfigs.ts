import type { IGlobalConfig } from './IGlobalConfig';
import type { IPluginDanmakuConfig } from './IPluginDanmakuConfig';
import type { IPluginUserConfig } from './IPluginUserConfig';

export interface IPluginConfigs {
  get<T extends keyof IGlobalConfig, V extends keyof IGlobalConfig[T]>(
    root: T,
    key: V
  ): IGlobalConfig[T][V];
  danmaku: IPluginDanmakuConfig;
  user: IPluginUserConfig;
}
