import type { TSendInterceptor } from '../types/TSendInterceptor';

export interface IRegisteredSendInterceptor {
  owner: string;
  handler: TSendInterceptor;
  priority: number;
}
