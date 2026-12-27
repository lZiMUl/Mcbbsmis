import axios from 'axios';
import Config from '../config';
import type { IBuvidResponse } from '../interfaces/IBuvidResponse';
import { LOGGER } from '../utils/logger';

export async function getBuvid(): Promise<string> {
  try {
    const { data } = await axios.request<IBuvidResponse>({
      url: 'https://api.bilibili.com/x/web-frontend/getbuvid',
      method: 'GET',
      timeout: 5000
    });
    return data.data.buvid ?? '';
  } catch (error: unknown) {
    LOGGER.warn({ err: error }, Config.LANGUAGE.translate('#113'));
    return '';
  }
}
