import type { TListenInterceptor } from '../types/TListenInterceptor';
import type { TSendInterceptor } from '../types/TSendInterceptor';

export interface IPluginInterceptorRegistry {
  send: (handler: TSendInterceptor) => () => void;
  listen: (handler: TListenInterceptor) => () => void;
}
