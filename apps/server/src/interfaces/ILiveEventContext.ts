import type BiliBiliService from '../service/biliBiliService';
import type MinecraftService from '../service/minecraftService';
import type TickerService from '../service/tickerService';
import type { ILiveEventMessages } from './ILiveEventMessages';
import type { IListenEventOptions } from './IListenEventOptions';

export interface ILiveEventContext {
  biliBiliService: BiliBiliService;
  getMinecraft: () => MinecraftService | undefined;
  tickerService: TickerService<string | number | null>;
  messages: ILiveEventMessages;
  status: IListenEventOptions;
  resourcePack: boolean;
}
