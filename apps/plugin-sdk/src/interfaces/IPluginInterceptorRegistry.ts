import type { IInterceptorOptions } from './IInterceptorOptions';
import type { TListenInterceptor } from '../types/TListenInterceptor';
import type { TSendInterceptor } from '../types/TSendInterceptor';

export interface IPluginInterceptorRegistry {
  send: (
    handler: TSendInterceptor,
    options?: IInterceptorOptions
  ) => () => void;
  listen: (
    handler: TListenInterceptor,
    options?: IInterceptorOptions
  ) => () => void;
}
