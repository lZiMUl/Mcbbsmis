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
import { LOGGER } from '../../utils/logger';
import { minecraftTemplate } from '../../utils/minecraftColor';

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
    ({ uname }: TUserJoin): void => {
      LOGGER.info(`${messages.join.replace('%s', `[${uname}]`)}`);
      tickerService.setData(ELiveEvent.USER_JOIN, uname);
      hideUserJoin(null);
    },
    status.join
  );
  biliBiliService.addService<TUserFollow>(
    ELiveEvent.USER_FOLLOW,
    ({ uname }: TUserFollow): void => {
      LOGGER.info(`[${uname}]: ${messages.follow}`);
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
    },
    status.follow
  );
  biliBiliService.addService<TUserShare>(
    ELiveEvent.USER_SHARE,
    ({ uname }: TUserShare): void => {
      LOGGER.info(`[${uname}]: ${messages.share}`);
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
    },
    status.share
  );
  biliBiliService.addService<IViewCount>(
    ELiveEvent.VIEW_COUNT,
    ({ num }: IViewCount): void => {
      tickerService.setData(ELiveEvent.VIEW_COUNT, num);
    },
    status.view
  );
  biliBiliService.addService<IOnlineCount>(
    ELiveEvent.ONLINE_COUNT,
    ({ count }: IOnlineCount): void => {
      tickerService.setData(ELiveEvent.ONLINE_COUNT, count);
    },
    status.online
  );

  biliBiliService.addService<TUserLike>(
    ELiveEvent.USER_LIKE,
    ({ uname }: TUserLike): void => {
      LOGGER.info(`[${uname}]: ${messages.like}`);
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
    },
    status.like
  );

  biliBiliService.addService<ISendDanmaku>(
    ELiveEvent.SEND_DANMAKU,
    ({
      uname,
      danmu,
      medalStatus,
      medalLevel,
      medalName
    }: ISendDanmaku): void => {
      const medal: string = medalStatus
        ? minecraftTemplate(
            `%c(${medalName} ${medalLevel}) `,
            EMinecraftColor.GOLD
          )
        : '';
      LOGGER.info(
        `[${medal.replace(EMinecraftColor.GOLD, '')}${uname}]: ${danmu}`
      );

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
    },
    status.danmaku
  );
  biliBiliService.addService<ISendGift>(
    ELiveEvent.SEND_GIFT,
    ({ uname, action, giftName, num }: ISendGift): void => {
      biliBiliService.giftDebounce(
        ({ uname, action, giftName, num }: ISendGift): void => {
          LOGGER.info(`[${uname}]: ${action} ${giftName} * ${num}`);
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
        },
        { uname, action, giftName, num }
      );
    },
    status.gift
  );
}
