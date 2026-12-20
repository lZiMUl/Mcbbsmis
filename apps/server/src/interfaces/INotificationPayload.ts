import type { IUserBaseInfo } from './IUserBaseInfo';

export interface INotificationPayload extends IUserBaseInfo {
  timestamp: number;
}
