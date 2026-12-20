import axios from 'axios';
import type { IBuvidResponse } from '../interfaces/IBuvidResponse';
import { LOGGER } from '../utils/loggerUtils';

export async function getBuvid(): Promise<string> {
  try {
    const { data } = await axios.request<IBuvidResponse>({
      url: 'https://api.bilibili.com/x/web-frontend/getbuvid',
      method: 'GET',
      timeout: 5000
    });
    return data.data.buvid ?? '';
  } catch (error: unknown) {
    LOGGER.warn({ err: error }, 'Failed to fetch buvid');
    return '';
  }
}
