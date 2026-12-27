import axios, { AxiosHeaders, AxiosResponse } from 'axios';
import QrcodeTerminal from 'qrcode-terminal';

import Config from '../config';
import { LOGGER } from './logger';
import BaseUtils from './base';
import CookieUtils from './cookie';
import { formatMessage } from './formatMessage';

const POLL_INTERVAL_MS: number = 2000;
const REQUEST_TIMEOUT_MS: number = 10000;
const MAX_CONSECUTIVE_POLL_FAILURES: number = 5;

type PollOutcome = 'continue' | 'stop';

interface PollState {
  readonly owner: AuthUtils;
  readonly uuid: string;
  readonly qrcodeKey: string;
  readonly headers: InstanceType<typeof AxiosHeaders>;
  timer: NodeJS.Timeout | null;
  stopped: boolean;
  consecutiveFailures: number;
}

function stopPolling(state: PollState): void {
  state.stopped = true;
  if (state.timer !== null) {
    clearTimeout(state.timer);
    state.timer = null;
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function pollOnce(state: PollState): Promise<PollOutcome> {
  if (state.stopped) {
    return 'stop';
  }
  let response: AxiosResponse;
  try {
    response = await axios({
      url: `https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=${state.qrcodeKey}&source=main-fe-header`,
      method: 'GET',
      headers: state.headers,
      timeout: REQUEST_TIMEOUT_MS
    });
  } catch (error: unknown) {
    if (state.stopped) {
      return 'stop';
    }
    state.consecutiveFailures += 1;
    const message: string = describeError(error);
    if (state.consecutiveFailures >= MAX_CONSECUTIVE_POLL_FAILURES) {
      LOGGER.error(
        formatMessage(Config.LANGUAGE.translate('#114'), [
          state.consecutiveFailures,
          message
        ])
      );
      stopPolling(state);
      state.owner.delete(state.uuid);
      BaseUtils.exitWithMessage();
      return 'stop';
    }
    LOGGER.warn(
      formatMessage(Config.LANGUAGE.translate('#115'), [
        state.consecutiveFailures,
        MAX_CONSECUTIVE_POLL_FAILURES,
        message
      ])
    );
    return 'continue';
  }
  if (state.stopped) {
    return 'stop';
  }
  state.consecutiveFailures = 0;
  try {
    const {
      data: {
        data: { code }
      }
    } = response;
    switch (code) {
      case 0: {
        LOGGER.info(Config.LANGUAGE.translate('#13'));
        state.owner.set(
          state.uuid,
          Reflect.get(response.headers, 'set-cookie')?.join('; ') as string
        );
        stopPolling(state);
        return 'stop';
      }

      case 86090: {
        LOGGER.info(Config.LANGUAGE.translate('#12'));
        return 'continue';
      }

      case 86101: {
        LOGGER.info(Config.LANGUAGE.translate('#11'));
        return 'continue';
      }

      default: {
        LOGGER.error(`${Config.LANGUAGE.translate('#14')} ${code}`);
        stopPolling(state);
        state.owner.delete(state.uuid);
        BaseUtils.exitWithMessage();
        return 'stop';
      }
    }
  } catch (error: unknown) {
    LOGGER.error(
      formatMessage(Config.LANGUAGE.translate('#116'), [describeError(error)])
    );
    stopPolling(state);
    state.owner.delete(state.uuid);
    BaseUtils.exitWithMessage();
    return 'stop';
  }
}

function schedulePoll(state: PollState): void {
  if (state.stopped) {
    return;
  }
  state.timer = setTimeout((): void => {
    state.timer = null;
    void pollOnce(state)
      .then((outcome: PollOutcome): void => {
        if (outcome === 'continue') {
          schedulePoll(state);
        }
      })
      .catch((error: unknown): void => {
        LOGGER.error(
          formatMessage(Config.LANGUAGE.translate('#117'), [
            describeError(error)
          ])
        );
        stopPolling(state);
      });
  }, POLL_INTERVAL_MS);
}

class AuthUtils extends CookieUtils {
  public static readonly QRCODE_URL: string =
    'https://passport.bilibili.com/x/passport-login/web/qrcode/generate?source=main-fe-header';
  public static readonly POLL_INTERVAL_MS: number = POLL_INTERVAL_MS;
  public static readonly REQUEST_TIMEOUT_MS: number = REQUEST_TIMEOUT_MS;
  public static readonly MAX_CONSECUTIVE_POLL_FAILURES: number =
    MAX_CONSECUTIVE_POLL_FAILURES;
  private static INSTANCE: AuthUtils;
  private headers: InstanceType<typeof AxiosHeaders> = new AxiosHeaders({
    'User-Agent': 'PostmanRuntime/7.43.0',
    Origin: 'https://www.bilibili.com',
    Referer: 'https://www.bilibili.com'
  });

  private constructor(uuid: string) {
    super();
    void this.getUser(uuid);
  }

  public static create(uuid: string): AuthUtils {
    if (!AuthUtils.INSTANCE) {
      AuthUtils.INSTANCE = new AuthUtils(uuid);
    }
    return AuthUtils.INSTANCE;
  }

  private async getUser(uuid: string): Promise<void> {
    if (super.has(uuid)) {
      return;
    }
    LOGGER.warn(Config.LANGUAGE.translate('#9'));
    try {
      const {
        data: {
          data: { url, qrcode_key }
        }
      } = await axios({
        url: AuthUtils.QRCODE_URL,
        method: 'GET',
        headers: this.headers,
        timeout: REQUEST_TIMEOUT_MS
      });
      LOGGER.info(Config.LANGUAGE.translate('#10'));
      QrcodeTerminal.generate(url, qrcode_key);
      this.startPolling(uuid, qrcode_key);
    } catch {
      LOGGER.error(Config.LANGUAGE.translate('#21'));
      super.delete(uuid);
      BaseUtils.exitWithMessage();
    }
  }

  private startPolling(uuid: string, qrcodeKey: string): void {
    const state: PollState = {
      owner: this,
      uuid,
      qrcodeKey,
      headers: this.headers,
      timer: null,
      stopped: false,
      consecutiveFailures: 0
    };
    schedulePoll(state);
  }
}

export default AuthUtils;
