import type { INotificationPayload } from '../../interfaces/INotificationPayload';
import type { IUserBaseInfo } from '../../interfaces/IUserBaseInfo';

export function createNotificationPayload({
  roomId,
  userName,
  userId
}: IUserBaseInfo): INotificationPayload {
  return {
    roomId,
    userName,
    userId,
    timestamp: Date.now()
  };
}
