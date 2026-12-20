import BiliSender, { IConfig } from 'bili-sender';
import { RawData, Server, WebSocket, WebSocketServer } from 'ws';
import { KeepLiveWS } from 'tiny-bilibili-ws';
import Config from '../config';
import { LOGGER } from '../utils/loggerUtils';
import AuthUnit from '../utils/authUtils';
import MinecraftService from './minecraftService';
import BiliBiliService from './biliBiliService';
import { ELiveEvent } from '../enums/ELiveEvent';
import type { IOnlineCount } from '../interfaces/IOnlineCount';
import type { ISendDanmaku } from '../interfaces/ISendDanmaku';
import type { ISendGift } from '../interfaces/ISendGift';
import type { TUserFollow } from '../types/TUserFollow';
import type { TUserJoin } from '../types/TUserJoin';
import type { TUserLike } from '../types/TUserLike';
import type { TUserShare } from '../types/TUserShare';
import type { IViewCount } from '../interfaces/IViewCount';
import TickerService from './tickerService';
import BaseUnit from '../utils/baseUtils';
import NotificationService from './notificationService';
import { ParseCookie } from '../tools/parseCookie';
import { getBuvid } from '../tools/getBuvid';

class WebsocketService extends WebSocketServer {
  private static INSTANCE: WebsocketService;
  private readonly auth: AuthUnit = AuthUnit.create(Config.APP_UUID);
  private readonly userConfig: IConfig = {
    Cookie: this.auth.get(Config.APP_UUID)
  };
  private readonly roomId: number = Config.get('bilibili', 'roomid');
  private readonly userName: string = Config.get('bilibili', 'username');
  private readonly resourcePack: boolean = Config.get('xbox', 'resourcePack');
  private readonly notificationService: NotificationService =
    new NotificationService(
      Config.NETWORK_URL.BaseUrl,
      Config.NETWORK_URL.NotificationsPath
    );

  private readonly bili: BiliSender = new BiliSender(
    this.roomId,
    this.userConfig
  );
  private minecraft: MinecraftService | undefined;
  private tickerService: TickerService<string | number | null> =
    new TickerService<string | number | null>();
  private readonly host: string;
  private readonly port: number;

  private constructor(host: string, port: number) {
    super({ host, port });
    this.host = host;
    this.port = port;
    void this.core();
  }

  public static create(): WebsocketService {
    if (!WebsocketService.INSTANCE) {
      WebsocketService.INSTANCE = new WebsocketService(
        Config.get('global', 'host'),
        Config.get('global', 'port')
      );
    }
    return WebsocketService.INSTANCE;
  }

  public async core(): Promise<void> {
    try {
      super.addListener('listening', (): void => {
        LOGGER.info(
          `${Config.LANGUAGE.translate('#18')} => /connect ws://${this.host === '0.0.0.0' ? '127.0.0.1' : this.host}:${this.port}`
        );
      });
      super.addListener(
        'connection',
        (socket: InstanceType<typeof WebSocket>): void => {
          LOGGER.info(Config.LANGUAGE.translate('#22'));
          this.minecraft = new MinecraftService(socket);
          this.minecraft?.sendMessage(
            `§9Status §a${Config.LANGUAGE.translate('#22')}`
          );
          socket.addListener('message', (rawData: RawData): void => {
            this.minecraft?.parseEventResult(rawData.toString(), this.bili);
          });
        }
      );

      const [
        loadingText,
        joinText,
        followText,
        shareText,
        viewText,
        onlineText,
        likeText
      ]: Array<string> = [
        Config.LANGUAGE.translate('#24'),
        Config.LANGUAGE.translate('#27'),
        Config.LANGUAGE.translate('#28'),
        Config.LANGUAGE.translate('#29'),
        Config.LANGUAGE.translate('#25'),
        Config.LANGUAGE.translate('#26'),
        Config.LANGUAGE.translate('#30')
      ];
      const [
        joinStatus,
        followStatus,
        shareStatus,
        viewStatus,
        onlineStatus,
        likeStatus,
        danmakuStatus,
        giftStatus
      ]: Array<boolean> = [
        Config.get('options', 'join'),
        Config.get('options', 'follow'),
        Config.get('options', 'share'),
        Config.get('options', 'view'),
        Config.get('options', 'online'),
        Config.get('options', 'like'),
        Config.get('options', 'danmaku'),
        Config.get('options', 'gift')
      ];

      const Cookie: ParseCookie = new ParseCookie(this.userConfig.Cookie);

      const uid: number | undefined = Cookie.get<number>('DedeUserID') ?? 0;
      const buvid: string = await getBuvid();

      try {
        await this.notificationService.notifications({
          roomId: this.roomId,
          userName: this.userName,
          userId: uid
        });
      } catch (err) {
        if (err instanceof Error) {
          LOGGER.error(err.message);
        }
      }

      const client: KeepLiveWS = new KeepLiveWS(this.roomId, {
        headers: {
          ...this.userConfig
        },
        ssl: true,
        platform: 'web',
        protover: 3,
        uid: Number(uid),
        buvid
      });

      this.tickerService.tick((): void => {
        const ActionBar: Array<string> = [];
        const joinUser: string | null = this.tickerService.getData<string>(
          ELiveEvent.USER_JOIN
        );

        if (joinStatus && joinUser) {
          ActionBar.push(
            `§f${joinText.replace('%s', `§b[§c${joinUser}§b]§f`)}`
          );
        }

        if (viewStatus) {
          ActionBar.push(
            `§f${viewText}§d: §b[§f${
              this.tickerService.getData<number>(ELiveEvent.VIEW_COUNT) ||
              loadingText
            }§b]`
          );
        }
        if (onlineStatus) {
          ActionBar.push(
            `§f${onlineText}§d: §b[§f${
              this.tickerService.getData<number>(ELiveEvent.ONLINE_COUNT) ||
              loadingText
            }§b]`
          );
        }
        if (ActionBar.length) {
          this.minecraft?.sendActionBar(ActionBar.join(' §g| '));
        }
      }, 0.45);

      LOGGER.info(Config.LANGUAGE.translate('#16'));
      await client.runWhenConnected();
      LOGGER.info(Config.LANGUAGE.translate('#17'));

      const biliBiliService: BiliBiliService = new BiliBiliService(client);
      const hideUserJoin: (data: null) => void = BaseUnit.debounce(
        (data: null): void => {
          this.tickerService.setData(ELiveEvent.USER_JOIN, data);
        },
        10
      );
      biliBiliService.addService<TUserJoin>(
        ELiveEvent.USER_JOIN,
        ({ uname }: TUserJoin): void => {
          LOGGER.info(`${joinText.replace('%s', `[${uname}]`)}`);
          this.tickerService.setData(ELiveEvent.USER_JOIN, uname);
          hideUserJoin(null);
        },
        joinStatus
      );
      biliBiliService.addService<TUserFollow>(
        ELiveEvent.USER_FOLLOW,
        ({ uname }: TUserFollow): void => {
          LOGGER.info(`[${uname}]: ${followText}`);
          this.minecraft?.sendMessage(
            `§9Follow §b[§c${uname}§b]§d: §g${followText}`
          );
        },
        followStatus
      );
      biliBiliService.addService<TUserShare>(
        ELiveEvent.USER_SHARE,
        ({ uname }: TUserShare): void => {
          LOGGER.info(`[${uname}]: ${shareText}`);
          this.minecraft?.sendMessage(
            `§9Share §b[§c${uname}§b]§d: §v${shareText}`
          );
        },
        shareStatus
      );
      biliBiliService.addService<IViewCount>(
        ELiveEvent.VIEW_COUNT,
        ({ num }: IViewCount): void => {
          this.tickerService.setData(ELiveEvent.VIEW_COUNT, num);
        },
        viewStatus
      );
      biliBiliService.addService<IOnlineCount>(
        ELiveEvent.ONLINE_COUNT,
        ({ count }: IOnlineCount): void => {
          this.tickerService.setData(ELiveEvent.ONLINE_COUNT, count);
        },
        onlineStatus
      );

      biliBiliService.addService<TUserLike>(
        ELiveEvent.USER_LIKE,
        ({ uname }: TUserLike): void => {
          LOGGER.info(`[${uname}]: ${likeText}`);
          this.minecraft?.sendMessage(
            `§9Like §b[§c${uname}§b]§d: §5${likeText}`
          );
        },
        likeStatus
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
            ? `§6(${medalName} ${medalLevel}) `
            : '';
          LOGGER.info(`[${medal.replace('§6', '')}${uname}]: ${danmu}`);

          this.minecraft?.sendMessage(
            `§9Danmaku §b[${medal}§c${uname}§b]§d: §b${
              this.resourcePack
                ? danmu.replace(/\[([^\]]+)\]/g, (name: string): string =>
                    Config.EMOJIS.getCodeByName(name)
                  )
                : danmu
            }`
          );
        },
        danmakuStatus
      );
      biliBiliService.addService<ISendGift>(
        ELiveEvent.SEND_GIFT,
        ({ uname, action, giftName, num }: ISendGift): void => {
          biliBiliService.giftDebounce(
            ({ uname, action, giftName, num }: ISendGift): void => {
              LOGGER.info(`[${uname}]: ${action} ${giftName} * ${num}`);
              this.minecraft?.sendMessage(
                `§9Gift §b[§c${uname}§b]§d: §6${action} §b${giftName} §6* §a${num}`
              );
            },
            { uname, action, giftName, num }
          );
        },
        giftStatus
      );

      ['error', 'close', 'wsClientError'].forEach((event: string): Server =>
        super.addListener(event, (): boolean => client.close())
      );
    } catch (error: unknown) {
      if (error instanceof Error) {
        LOGGER.error(error);
      }
    }
  }
}

export default WebsocketService;
