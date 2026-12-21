import type { ISendInterceptEvent } from '../interfaces/ISendInterceptEvent';
import type { ISendInterceptResult } from '../interfaces/ISendInterceptResult';

export type TSendInterceptor = (
  event: ISendInterceptEvent
) => ISendInterceptResult | void;
