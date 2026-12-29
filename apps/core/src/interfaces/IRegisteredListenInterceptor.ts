import type { TListenInterceptor } from '../types/TListenInterceptor';

export interface IRegisteredListenInterceptor {
  owner: string;
  handler: TListenInterceptor;
  priority: number;
}
