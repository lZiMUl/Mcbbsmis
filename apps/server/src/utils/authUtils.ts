import axios, { AxiosHeaders, AxiosResponse } from 'axios';
import QrcodeTerminal from 'qrcode-terminal';

import Config from '../config';
import { LOGGER } from './loggerUtils';
import BaseUtils from './baseUtils';
import CookieUtils from './cookieUtils';

class AuthUtils extends CookieUtils {
  public static readonly QRCODE_URL: string =
    'https://passport.bilibili.com/x/passport-login/web/qrcode/generate?source=main-fe-header';
  private static INSTANCE: AuthUtils;
  private headers: InstanceType<typeof AxiosHeaders> = new AxiosHeaders({
    'User-Agent': 'PostmanRuntime/7.43.0',
    Origin: 'https://www.bilibili.com',
    Referer: 'https://www.bilibili.com'
  });

  private constructor(uuid: string) {
    super();
    this.getUser(uuid);
  }

  public static create(uuid: string): AuthUtils {
    if (!AuthUtils.INSTANCE) {
      AuthUtils.INSTANCE = new AuthUtils(uuid);
    }
    return AuthUtils.INSTANCE;
  }

  private async getUser(uuid: string): Promise<void> {
    if (!super.has(uuid)) {
      LOGGER.warn(Config.LANGUAGE.translate('#9'));
      try {
        const {
          data: {
            data: { url, qrcode_key }
          }
        } = await axios({
          url: AuthUtils.QRCODE_URL,
          method: 'GET',
          headers: this.headers
        });
        LOGGER.info(Config.LANGUAGE.translate('#10'));
        QrcodeTerminal.generate(url, qrcode_key);
        const checkLogin: NodeJS.Timeout = setInterval(
          async (): Promise<void> => {
            const data: AxiosResponse = await axios({
              url: `https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=${qrcode_key}&source=main-fe-header`,
              method: 'GET',
              headers: this.headers
            });
            const {
              data: {
                data: { code }
              }
            } = data;
            switch (code) {
              case 0:
                {
                  LOGGER.info(Config.LANGUAGE.translate('#13'));
                  super.set(
                    uuid,
                    Reflect.get(data.headers, 'set-cookie')?.join(
                      '; '
                    ) as string
                  );
                  clearInterval(checkLogin);
                }
                break;

              case 86090:
                {
                  LOGGER.info(Config.LANGUAGE.translate('#12'));
                }
                break;

              case 86101:
                {
                  LOGGER.info(Config.LANGUAGE.translate('#11'));
                }
                break;

              default: {
                LOGGER.error(`${Config.LANGUAGE.translate('#14')} ${code}`);
                super.delete(uuid);
                BaseUtils.exitWithMessage();
              }
            }
          },
          2000
        );
      } catch {
        LOGGER.error(Config.LANGUAGE.translate('#21'));
        super.delete(uuid);
        BaseUtils.exitWithMessage();
      }
    }
  }
}

export default AuthUtils;
