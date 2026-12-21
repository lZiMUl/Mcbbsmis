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
import { minecraftColor } from '../../utils/minecraftColor';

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
        `${minecraftColor(EMinecraftColor.BLUE)}Follow ${minecraftColor(
          EMinecraftColor.AQUA
        )}[${minecraftColor(EMinecraftColor.RED)}${uname}${minecraftColor(
          EMinecraftColor.AQUA
        )}]${minecraftColor(EMinecraftColor.LIGHT_PURPLE)}: §g${
          messages.follow
        }`
      );
    },
    status.follow
  );
  biliBiliService.addService<TUserShare>(
    ELiveEvent.USER_SHARE,
    ({ uname }: TUserShare): void => {
      LOGGER.info(`[${uname}]: ${messages.share}`);
      getMinecraft()?.sendMessage(
        `${minecraftColor(EMinecraftColor.BLUE)}Share ${minecraftColor(
          EMinecraftColor.AQUA
        )}[${minecraftColor(EMinecraftColor.RED)}${uname}${minecraftColor(
          EMinecraftColor.AQUA
        )}]${minecraftColor(EMinecraftColor.LIGHT_PURPLE)}: §v${messages.share}`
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
        `${minecraftColor(EMinecraftColor.BLUE)}Like ${minecraftColor(
          EMinecraftColor.AQUA
        )}[${minecraftColor(EMinecraftColor.RED)}${uname}${minecraftColor(
          EMinecraftColor.AQUA
        )}]${minecraftColor(
          EMinecraftColor.LIGHT_PURPLE
        )}: ${minecraftColor(EMinecraftColor.DARK_PURPLE)}${messages.like}`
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
        ? `${minecraftColor(EMinecraftColor.GOLD)}(${medalName} ${medalLevel}) `
        : '';
      LOGGER.info(
        `[${medal.replace(minecraftColor(EMinecraftColor.GOLD), '')}${uname}]: ${danmu}`
      );

      getMinecraft()?.sendMessage(
        `${minecraftColor(EMinecraftColor.BLUE)}Danmaku ${minecraftColor(
          EMinecraftColor.AQUA
        )}[${medal}${minecraftColor(EMinecraftColor.RED)}${uname}${minecraftColor(
          EMinecraftColor.AQUA
        )}]${minecraftColor(
          EMinecraftColor.LIGHT_PURPLE
        )}: ${minecraftColor(EMinecraftColor.AQUA)}${
          resourcePack
            ? danmu.replace(/\[([^\]]+)\]/g, (name: string): string =>
                Config.EMOJIS.getCodeByName(name)
              )
            : danmu
        }`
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
            `${minecraftColor(EMinecraftColor.BLUE)}Gift ${minecraftColor(
              EMinecraftColor.AQUA
            )}[${minecraftColor(EMinecraftColor.RED)}${uname}${minecraftColor(
              EMinecraftColor.AQUA
            )}]${minecraftColor(
              EMinecraftColor.LIGHT_PURPLE
            )}: ${minecraftColor(EMinecraftColor.GOLD)}${action} ${minecraftColor(
              EMinecraftColor.AQUA
            )}${giftName} ${minecraftColor(EMinecraftColor.GOLD)}* ${minecraftColor(
              EMinecraftColor.GREEN
            )}${num}`
          );
        },
        { uname, action, giftName, num }
      );
    },
    status.gift
  );
}
