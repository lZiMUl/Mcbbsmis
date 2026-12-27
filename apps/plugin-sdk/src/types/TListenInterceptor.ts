import type { IListenInterceptEvent } from '../interfaces/IListenInterceptEvent';
import type { IListenInterceptResult } from '../interfaces/IListenInterceptResult';

/**
 * Synchronous listen interceptor. Higher priority interceptors run first and
 * ties keep registration order. Returning a Promise is not supported: the
 * Promise is ignored with a warning and any rejection is logged instead of
 * being left unhandled.
 */
export type TListenInterceptor = (
  event: IListenInterceptEvent
) => IListenInterceptResult | void;
