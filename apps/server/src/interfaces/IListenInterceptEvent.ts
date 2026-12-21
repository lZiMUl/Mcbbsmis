import type { TListenSource } from '../types/TListenSource';

export interface IListenInterceptEvent {
  source: TListenSource;
  event: string;
  data: unknown;
}
