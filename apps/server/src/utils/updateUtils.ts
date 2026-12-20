import axios, { AxiosResponse } from 'axios';
import semver from 'semver';

import { version as localVersion } from '../../package.json';
import Config from '../config';
import { LOGGER } from './loggerUtils';
import type { IVersionResult } from '../interfaces/IVersionResult';

async function UpdateUtils(): Promise<void> {
  try {
    const { data }: AxiosResponse<IVersionResult> = await axios<IVersionResult>(
      {
        baseURL: Config.NETWORK_URL.BaseUrl,
        url: Config.NETWORK_URL.UpdatePath,
        method: 'GET',
        timeout: 5000
      }
    );

    const { version: remoteVersion }: IVersionResult = data;
    if (semver.gt(remoteVersion, localVersion)) {
      LOGGER.warn(Config.LANGUAGE.translate('#4'));
    } else {
      LOGGER.info(Config.LANGUAGE.translate('#31'));
    }
  } catch {
    LOGGER.error(Config.LANGUAGE.translate('#5'));
  }
}

export default UpdateUtils;
