import type { IGlobalConfigBilibili } from './IGlobalConfigBilibili';
import type { IGlobalConfigCrossPlatform } from './IGlobalConfigCrossPlatform';
import type { IGlobalConfigGlobal } from './IGlobalConfigGlobal';
import type { IGlobalConfigOptions } from './IGlobalConfigOptions';
import type { IGlobalConfigXbox } from './IGlobalConfigXbox';

export interface IGlobalConfig {
  global: IGlobalConfigGlobal;
  options: IGlobalConfigOptions;
  bilibili: IGlobalConfigBilibili;
  xbox: IGlobalConfigXbox;
  crossPlatform: IGlobalConfigCrossPlatform;
}
