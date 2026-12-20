import axios, { AxiosInstance } from 'axios';

import type { INotificationPayload } from '../interfaces/INotificationPayload';
import type { IUserBaseInfo } from '../interfaces/IUserBaseInfo';

class NotificationService {
  private readonly axios: AxiosInstance;
  private readonly url: string;

  public constructor(baseUrl: string, url: string) {
    this.axios = axios.create({
      baseURL: baseUrl,
      timeout: 5000
    });
    this.url = url;
  }

  public async notifications({
    roomId,
    userName,
    userId
  }: IUserBaseInfo): Promise<void> {
    const payload: INotificationPayload = {
      roomId,
      userName,
      userId,
      timestamp: Date.now()
    };

    await this.axios.post(this.url, payload);
  }
}

export default NotificationService;
