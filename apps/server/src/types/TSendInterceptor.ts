import type { ISendInterceptEvent } from '../interfaces/ISendInterceptEvent';
import type { ISendInterceptResult } from '../interfaces/ISendInterceptResult';

/**
 * Synchronous send interceptor. Higher priority interceptors run first and
 * ties keep registration order. Returning a Promise is not supported: the
 * Promise is ignored with a warning and any rejection is logged instead of
 * being left unhandled.
 */
export type TSendInterceptor = (
  event: ISendInterceptEvent
) => ISendInterceptResult | void;
