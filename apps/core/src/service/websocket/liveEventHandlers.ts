import Config from '../../config';
import { ELiveEvent } from '../../enums/ELiveEvent';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import type { ILiveEventContext } from '../../interfaces/ILiveEventContext';
import type { IOnlineCount } from '../../interfaces/IOnlineCount';
import type { ISendDanmaku } from '../../interfaces/ISendDanmaku';
import type { ISendGift } from '../../interfaces/ISendGift';
import type { IViewCount } from '../../interfaces/IViewCount';
import type { TUserFollow } from '../../types/TUserFollow';
import type { TUserJoin } from '../../types/TUserJoin';
import type { TUserLike } from '../../types/TUserLike';
import type { TUserShare } from '../../types/TUserShare';
import BaseUnit from '../../utils/base';
import { formatMessage } from '../../utils/formatMessage';
import { LOGGER } from '../../utils/logger';
import { minecraftTemplate } from '../../utils/minecraftColor';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function safeHandler(
  eventName: string,
  handler: (payload: unknown, suppressed: boolean, override?: string) => void
): (payload: unknown, suppressed?: boolean, override?: string) => void {
  return (payload: unknown, suppressed?: boolean, override?: string): void => {
    try {
      handler(payload, suppressed ?? false, override);
    } catch (error: unknown) {
      LOGGER.warn(
        { err: error },
        formatMessage(Config.LANGUAGE.translate('159'), [eventName])
      );
    }
  };
}

export function registerLiveEventHandlers(context: ILiveEventContext): void {
  const {
    biliBiliService,
    getMinecraft,
    tickerService,
    messages,
    status,
    resourcePack
  } = context;

  const hideUserJoin: (data?: null) => void = BaseUnit.debounce(
    (data: null): void => {
      tickerService.setData(ELiveEvent.USER_JOIN, data);
    },
    10
  );

  biliBiliService.addService<TUserJoin>(
    ELiveEvent.USER_JOIN,
    safeHandler(
      ELiveEvent.USER_JOIN,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || !isString(payload.uname)) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.USER_JOIN
            ])
          );
          return;
        }
        const { uname } = payload;
        LOGGER.info(messages.join.replace('%s', `[${uname}]`));
        if (override !== void 0) {
          tickerService.setOverride(ELiveEvent.USER_JOIN, override);
          hideUserJoin(null);
        } else if (!suppressed) {
          tickerService.setData(ELiveEvent.USER_JOIN, uname);
          hideUserJoin(null);
        }
      }
    ),
    status.join
  );
  biliBiliService.addService<TUserFollow>(
    ELiveEvent.USER_FOLLOW,
    safeHandler(
      ELiveEvent.USER_FOLLOW,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || !isString(payload.uname)) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.USER_FOLLOW
            ])
          );
          return;
        }
        const { uname } = payload;
        LOGGER.info(
          formatMessage(Config.LANGUAGE.translate('166'), [
            uname,
            messages.follow
          ])
        );
        if (override !== void 0) {
          getMinecraft()?.sendMessage(override);
        } else if (!suppressed) {
          getMinecraft()?.sendMessage(
            minecraftTemplate(
              `%cFollow %c[%c${uname}%c]%c: §g${messages.follow}`,
              EMinecraftColor.BLUE,
              EMinecraftColor.AQUA,
              EMinecraftColor.RED,
              EMinecraftColor.AQUA,
              EMinecraftColor.LIGHT_PURPLE
            )
          );
        }
      }
    ),
    status.follow
  );
  biliBiliService.addService<TUserShare>(
    ELiveEvent.USER_SHARE,
    safeHandler(
      ELiveEvent.USER_SHARE,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || !isString(payload.uname)) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.USER_SHARE
            ])
          );
          return;
        }
        const { uname } = payload;
        LOGGER.info(
          formatMessage(Config.LANGUAGE.translate('166'), [
            uname,
            messages.share
          ])
        );
        if (override !== void 0) {
          getMinecraft()?.sendMessage(override);
        } else if (!suppressed) {
          getMinecraft()?.sendMessage(
            minecraftTemplate(
              `%cShare %c[%c${uname}%c]%c: §v${messages.share}`,
              EMinecraftColor.BLUE,
              EMinecraftColor.AQUA,
              EMinecraftColor.RED,
              EMinecraftColor.AQUA,
              EMinecraftColor.LIGHT_PURPLE
            )
          );
        }
      }
    ),
    status.share
  );
  biliBiliService.addService<IViewCount>(
    ELiveEvent.VIEW_COUNT,
    safeHandler(
      ELiveEvent.VIEW_COUNT,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || typeof payload.num !== 'number') {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.VIEW_COUNT
            ])
          );
          return;
        }
        if (override !== void 0) {
          tickerService.setOverride(ELiveEvent.VIEW_COUNT, override);
        } else if (!suppressed) {
          tickerService.setData(ELiveEvent.VIEW_COUNT, payload.num);
        }
      }
    ),
    status.view
  );
  biliBiliService.addService<IOnlineCount>(
    ELiveEvent.ONLINE_COUNT,
    safeHandler(
      ELiveEvent.ONLINE_COUNT,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || typeof payload.count !== 'number') {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.ONLINE_COUNT
            ])
          );
          return;
        }
        if (override !== void 0) {
          tickerService.setOverride(ELiveEvent.ONLINE_COUNT, override);
        } else if (!suppressed) {
          tickerService.setData(ELiveEvent.ONLINE_COUNT, payload.count);
        }
      }
    ),
    status.online
  );

  biliBiliService.addService<TUserLike>(
    ELiveEvent.USER_LIKE,
    safeHandler(
      ELiveEvent.USER_LIKE,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (!isRecord(payload) || !isString(payload.uname)) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.USER_LIKE
            ])
          );
          return;
        }
        const { uname } = payload;
        LOGGER.info(
          formatMessage(Config.LANGUAGE.translate('166'), [
            uname,
            messages.like
          ])
        );
        if (override !== void 0) {
          getMinecraft()?.sendMessage(override);
        } else if (!suppressed) {
          getMinecraft()?.sendMessage(
            minecraftTemplate(
              `%cLike %c[%c${uname}%c]%c: %c${messages.like}`,
              EMinecraftColor.BLUE,
              EMinecraftColor.AQUA,
              EMinecraftColor.RED,
              EMinecraftColor.AQUA,
              EMinecraftColor.LIGHT_PURPLE,
              EMinecraftColor.DARK_PURPLE
            )
          );
        }
      }
    ),
    status.like
  );

  biliBiliService.addService<ISendDanmaku>(
    ELiveEvent.SEND_DANMAKU,
    safeHandler(
      ELiveEvent.SEND_DANMAKU,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (
          !isRecord(payload) ||
          !isString(payload.uname) ||
          !isString(payload.danmu) ||
          typeof payload.medalStatus !== 'boolean'
        ) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.SEND_DANMAKU
            ])
          );
          return;
        }
        const { uname, danmu, medalStatus, medalLevel, medalName } = payload;
        const safeMedalLevel: number =
          typeof medalLevel === 'number' ? medalLevel : 0;
        const safeMedalName: string = isString(medalName) ? medalName : '';
        const medal: string = medalStatus
          ? minecraftTemplate(
              `%c(${safeMedalName} ${safeMedalLevel}) `,
              EMinecraftColor.GOLD
            )
          : '';
        LOGGER.info(
          formatMessage(Config.LANGUAGE.translate('167'), [
            medal.replace(EMinecraftColor.GOLD, ''),
            uname,
            danmu
          ])
        );

        if (override !== void 0) {
          getMinecraft()?.sendMessage(override);
        } else if (!suppressed) {
          getMinecraft()?.sendMessage(
            minecraftTemplate(
              `%cDanmaku %c[${medal}%c${uname}%c]%c: %c${
                resourcePack
                  ? danmu.replace(/\[([^\]]+)\]/g, (name: string): string =>
                      Config.EMOJIS.getCodeByName(name)
                    )
                  : danmu
              }`,
              EMinecraftColor.BLUE,
              EMinecraftColor.AQUA,
              EMinecraftColor.RED,
              EMinecraftColor.AQUA,
              EMinecraftColor.LIGHT_PURPLE,
              EMinecraftColor.AQUA
            )
          );
        }
      }
    ),
    status.danmaku
  );
  biliBiliService.addService<ISendGift>(
    ELiveEvent.SEND_GIFT,
    safeHandler(
      ELiveEvent.SEND_GIFT,
      (payload: unknown, suppressed: boolean, override?: string): void => {
        if (
          !isRecord(payload) ||
          !isString(payload.uname) ||
          !isString(payload.action) ||
          !isString(payload.giftName) ||
          typeof payload.num !== 'number'
        ) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('160'), [
              ELiveEvent.SEND_GIFT
            ])
          );
          return;
        }
        const { uname, action, giftName, num } = payload;
        biliBiliService.giftDebounce(
          (
            { uname, action, giftName, num }: ISendGift,
            suppressed: boolean,
            override?: string
          ): void => {
            LOGGER.info(
              formatMessage(Config.LANGUAGE.translate('168'), [
                uname,
                action,
                giftName,
                num
              ])
            );
            if (override !== void 0) {
              getMinecraft()?.sendMessage(override);
            } else if (!suppressed) {
              getMinecraft()?.sendMessage(
                minecraftTemplate(
                  `%cGift %c[%c${uname}%c]%c: %c${action} %c${giftName} %c* %c${num}`,
                  EMinecraftColor.BLUE,
                  EMinecraftColor.AQUA,
                  EMinecraftColor.RED,
                  EMinecraftColor.AQUA,
                  EMinecraftColor.LIGHT_PURPLE,
                  EMinecraftColor.GOLD,
                  EMinecraftColor.AQUA,
                  EMinecraftColor.GOLD,
                  EMinecraftColor.GREEN
                )
              );
            }
          },
          { uname, action, giftName, num },
          suppressed,
          override
        );
      }
    ),
    status.gift
  );
}
