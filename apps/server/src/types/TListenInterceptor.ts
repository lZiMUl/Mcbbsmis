import type { IListenInterceptEvent } from '../interfaces/IListenInterceptEvent';
import type { IListenInterceptResult } from '../interfaces/IListenInterceptResult';

export type TListenInterceptor = (
  event: IListenInterceptEvent
) => IListenInterceptResult | void;
