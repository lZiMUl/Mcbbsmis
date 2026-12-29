import BiliSender, { IConfig } from 'bili-sender';
import { WebSocket, WebSocketServer } from 'ws';
import type { IncomingMessage } from 'http';
import { KeepLiveWS } from 'tiny-bilibili-ws';
import Config from '../config';
import { formatMessage } from '../utils/formatMessage';
import { LOGGER } from '../utils/logger';
import AuthUnit from '../utils/auth';
import MinecraftService from './minecraftService';
import BiliBiliService from './biliBiliService';
import TickerService from './tickerService';
import NotificationService from './notificationService';
import type { ILiveEventMessages } from '../interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../interfaces/IListenEventOptions';
import { ParseCookie } from '../tools/parseCookie';
import { getBuvid } from '../tools/getBuvid';
import { buildActionBar } from './websocket/actionBar';
import {
  BILIBILI_CONNECT_TIMEOUT_MS,
  connectBilibiliWithRetry
} from './websocket/bilibiliConnection';
import type { IBilibiliConnectHandle } from './websocket/bilibiliConnection';
import {
  createLiveEventMessages,
  createListenEventOptions
} from './websocket/liveEventConfig';
import { registerLiveEventHandlers } from './websocket/liveEventHandlers';
import { attachMinecraftConnection } from './websocket/minecraftConnection';
import { isLocalOrLanAddress } from './websocket/connectionAccess';
import BlacklistService from './blacklistService';
import KeywordService from './keywordService';
import PluginRuntimeService from './pluginRuntimeService';

class WebsocketService extends WebSocketServer {
  private static INSTANCE: WebsocketService | undefined;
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
  private readonly messages: ILiveEventMessages = createLiveEventMessages();
  private readonly status: IListenEventOptions = createListenEventOptions();
  private readonly host: string;
  private readonly port: number;
  private connectionHandle: IBilibiliConnectHandle | undefined;
  private stopping: boolean = false;
  private stopPromise: Promise<void> | undefined = void 0;

  private constructor(host: string, port: number) {
    super({ host, port });
    this.host = host;
    this.port = port;
    super.addListener('error', (error: unknown): void => {
      LOGGER.error(
        formatMessage(Config.LANGUAGE.translate('151'), [
          error instanceof Error ? error.message : String(error)
        ])
      );
      this.connectionHandle?.stop();
    });
    super.addListener('close', (): void => {
      LOGGER.warn(Config.LANGUAGE.translate('152'));
      this.tickerService.stop();
      this.connectionHandle?.stop();
    });
    super.addListener('wsClientError', (error: unknown): void => {
      LOGGER.error(
        formatMessage(Config.LANGUAGE.translate('153'), [
          error instanceof Error ? error.message : String(error)
        ])
      );
      this.connectionHandle?.stop();
    });
    void this.core();
  }

  public static create(): WebsocketService {
    const existing: WebsocketService | undefined = WebsocketService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: WebsocketService = new WebsocketService(
      Config.get('global', 'host'),
      Config.get('global', 'port')
    );
    WebsocketService.INSTANCE = created;
    return created;
  }

  public static getExisting(): WebsocketService | undefined {
    return WebsocketService.INSTANCE;
  }

  public async stop(): Promise<void> {
    if (this.stopping) {
      const pending: Promise<void> | undefined = this.stopPromise;
      if (pending !== void 0) {
        await pending;
      }
      return;
    }
    this.stopping = true;
    this.stopPromise = this.performStop();
    await this.stopPromise;
  }

  private async performStop(): Promise<void> {
    this.closeConnectedClients();
    this.tickerService.stop();
    const handle: IBilibiliConnectHandle | undefined = this.connectionHandle;
    this.connectionHandle = void 0;
    handle?.stop();
    this.minecraft = void 0;
    PluginRuntimeService.getInstance().attachMinecraftSender(void 0);
    await this.closeServer();
  }

  private closeConnectedClients(): void {
    const clients: Array<InstanceType<typeof WebSocket>> = Array.from(
      this.clients
    );
    for (const client of clients) {
      try {
        client.close(1001, 'Server shutting down');
      } catch (error: unknown) {
        LOGGER.warn(
          formatMessage(Config.LANGUAGE.translate('154'), [
            error instanceof Error ? error.message : String(error)
          ])
        );
      }
    }
  }

  private closeServer(): Promise<void> {
    return new Promise<void>((resolve: () => void): void => {
      try {
        super.close((error?: Error): void => {
          if (error !== void 0) {
            const code: string | undefined = (error as NodeJS.ErrnoException)
              .code;
            if (code !== 'ERR_SERVER_NOT_RUNNING') {
              LOGGER.warn(
                formatMessage(Config.LANGUAGE.translate('155'), [error.message])
              );
            }
          }
          resolve();
        });
      } catch (error: unknown) {
        LOGGER.warn(
          formatMessage(Config.LANGUAGE.translate('155'), [
            error instanceof Error ? error.message : String(error)
          ])
        );
        resolve();
      }
    });
  }

  private startActionBarTicker(): void {
    this.tickerService.tick((): void => {
      const actionBar: Array<string> = buildActionBar(
        this.tickerService,
        this.messages,
        this.status
      );
      if (actionBar.length) {
        this.minecraft?.sendActionBar(actionBar.join(' §g| '));
      }
    }, 0.45);
  }

  public async core(): Promise<void> {
    try {
      PluginRuntimeService.getInstance().attachBiliSender(this.bili);
      super.addListener('listening', (): void => {
        LOGGER.info(
          `${Config.LANGUAGE.translate('18')} => /connect ws://${this.host === '0.0.0.0' ? '127.0.0.1' : this.host}:${this.port}`
        );
      });
      super.addListener(
        'connection',
        (
          socket: InstanceType<typeof WebSocket>,
          request: IncomingMessage
        ): void => {
          const address: string | undefined = request.socket.remoteAddress;
          if (!isLocalOrLanAddress(address)) {
            LOGGER.warn(
              Config.LANGUAGE.translate('79').replace(
                '%s',
                address ?? 'unknown'
              )
            );
            socket.close(1008, 'Forbidden');
            return;
          }
          if (this.minecraft) {
            LOGGER.warn(Config.LANGUAGE.translate('80'));
            socket.close(1008, 'Already connected');
            return;
          }
          let attached: MinecraftService | undefined = void 0;
          attachMinecraftConnection(
            socket,
            this.bili,
            (): MinecraftService | undefined => this.minecraft,
            (minecraft: MinecraftService): void => {
              attached = minecraft;
              this.minecraft = minecraft;
              PluginRuntimeService.getInstance().attachMinecraftSender(
                minecraft
              );
            }
          );
          this.startActionBarTicker();
          socket.addListener('close', (): void => {
            if (attached !== void 0 && this.minecraft === attached) {
              this.minecraft = void 0;
              PluginRuntimeService.getInstance().attachMinecraftSender(void 0);
              this.tickerService.stop();
            }
          });
        }
      );

      const cookie: ParseCookie = new ParseCookie(this.userConfig.Cookie);
      const uid: number | undefined = cookie.get<number>('DedeUserID') ?? 0;
      const buvid: string = await getBuvid();

      // Fire-and-forget: a slow notification endpoint must not delay the live connection.
      void this.notificationService
        .notifications({
          roomId: this.roomId,
          userName: this.userName,
          userId: uid
        })
        .catch((err: unknown): void => {
          if (err instanceof Error) {
            LOGGER.error(err.message);
          }
        });

      LOGGER.info(Config.LANGUAGE.translate('16'));
      const handle: IBilibiliConnectHandle = connectBilibiliWithRetry(
        (): KeepLiveWS =>
          new KeepLiveWS(this.roomId, {
            headers: {
              ...this.userConfig
            },
            ssl: true,
            platform: 'web',
            protover: 3,
            uid: Number(uid),
            buvid
          }),
        {
          onTimeout: (): void => {
            LOGGER.error(
              formatMessage(Config.LANGUAGE.translate('156'), [
                BILIBILI_CONNECT_TIMEOUT_MS
              ])
            );
          },
          onAttemptError: (error: unknown, attempt: number): void => {
            LOGGER.error(
              formatMessage(Config.LANGUAGE.translate('157'), [
                attempt,
                error instanceof Error ? error.message : String(error)
              ])
            );
          },
          onClientEvent: (message: string): void => {
            LOGGER.error(message);
          },
          onRetry: (delayMs: number, attempt: number): void => {
            LOGGER.warn(
              formatMessage(Config.LANGUAGE.translate('158'), [
                delayMs,
                attempt
              ])
            );
          }
        }
      );
      this.connectionHandle = handle;
      const client: KeepLiveWS = await handle.connected;

      LOGGER.info(Config.LANGUAGE.translate('17'));

      const biliBiliService: BiliBiliService = new BiliBiliService(
        client,
        PluginRuntimeService.getInstance(),
        BlacklistService.getInstance(),
        KeywordService.getInstance()
      );
      registerLiveEventHandlers({
        biliBiliService,
        getMinecraft: (): MinecraftService | undefined => this.minecraft,
        tickerService: this.tickerService,
        messages: this.messages,
        status: this.status,
        resourcePack: this.resourcePack
      });
    } catch (error: unknown) {
      if (error instanceof Error) {
        LOGGER.error(error);
      }
    }
  }
}

export default WebsocketService;
