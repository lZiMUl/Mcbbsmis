import axios, { AxiosInstance } from 'axios';

const NOTIFICATION_TIMEOUT: number = 5000;

export function createNotificationClient(baseUrl: string): AxiosInstance {
  return axios.create({
    baseURL: baseUrl,
    timeout: NOTIFICATION_TIMEOUT
  });
}
