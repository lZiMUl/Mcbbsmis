import type { TDisposer } from '../types/TDisposer';
import type { TListenInterceptor } from '../types/TListenInterceptor';
import type { TSendInterceptor } from '../types/TSendInterceptor';
import type { IInterceptorOptions } from './IInterceptorOptions';

export interface IPluginInterceptorRegistry {
  send: (handler: TSendInterceptor, options?: IInterceptorOptions) => TDisposer;
  listen: (
    handler: TListenInterceptor,
    options?: IInterceptorOptions
  ) => TDisposer;
}
