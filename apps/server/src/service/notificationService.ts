import type { AxiosInstance } from 'axios';

import type { IUserBaseInfo } from '../interfaces/IUserBaseInfo';
import { createNotificationClient } from './notification/notificationClient';
import { createNotificationPayload } from './notification/notificationPayload';

class NotificationService {
  private readonly axios: AxiosInstance;
  private readonly url: string;

  public constructor(baseUrl: string, url: string) {
    this.axios = createNotificationClient(baseUrl);
    this.url = url;
  }

  public async notifications(info: IUserBaseInfo): Promise<void> {
    await this.axios.post(this.url, createNotificationPayload(info));
  }
}

export default NotificationService;
