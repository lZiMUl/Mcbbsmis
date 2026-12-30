import EventEmitter from 'node:events';
import type { KeepLiveWS } from 'tiny-bilibili-ws';

import { ELiveEvent } from '../enums/ELiveEvent';
import type { IBlacklistFilter } from '../interfaces/IBlacklistFilter';
import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
import type { IKeywordEvent } from '../interfaces/IKeywordEvent';
import type { IKeywordMatcher } from '../interfaces/IKeywordMatcher';
import type { IKeywordTrigger } from '../interfaces/IKeywordTrigger';
import type { ISendDanmaku } from '../interfaces/ISendDanmaku';
import type { ISendGift } from '../interfaces/ISendGift';
import GiftDebouncer from './bilibili/giftDebouncer';
import InteractWordDecoder from './bilibili/interactWordDecoder';
import { bindBiliSocketEvents } from './bilibili/socketEventBindings';
import PluginRuntimeService from './pluginRuntimeService';

class BiliBiliService extends EventEmitter {
  private readonly giftDebouncer: GiftDebouncer = new GiftDebouncer();
  private readonly pluginRuntime: PluginRuntimeService;
  private readonly blacklist: IBlacklistFilter | undefined;
  private readonly keywordMatcher: IKeywordMatcher | undefined;

  public constructor(
    socket: KeepLiveWS,
    pluginRuntime: PluginRuntimeService = PluginRuntimeService.getInstance(),
    blacklist?: IBlacklistFilter,
    keywordMatcher?: IKeywordMatcher
  ) {
    super();
    this.pluginRuntime = pluginRuntime;
    this.blacklist = blacklist;
    this.keywordMatcher = keywordMatcher;
    bindBiliSocketEvents(socket, this, new InteractWordDecoder());
  }

  public addService<T>(
    event: ELiveEvent,
    cb: (data: T, suppressed?: boolean, override?: string) => void,
    status: boolean = false
  ): void {
    if (status) {
      super.addListener(event, cb);
    }
  }

  public giftDebounce<T extends ISendGift>(
    cb: (data: T, suppressed: boolean, override?: string) => void,
    data: T,
    suppressed: boolean = false,
    override?: string
  ): void {
    this.giftDebouncer.debounce<T>(cb, data, suppressed, override);
  }

  public emit(eventName: ELiveEvent, ...args: unknown[]): boolean {
    const data: unknown = args.at(0);
    if (this.isBlocked(eventName, data)) {
      return false;
    }
    const intercepted: IInterceptedListen = this.pluginRuntime.interceptListen({
      source: 'bilibili',
      event: eventName,
      data
    });
    if (eventName === ELiveEvent.SEND_DANMAKU) {
      const danmaku: ISendDanmaku = data as ISendDanmaku;
      this.pluginRuntime.notifyDanmaku(danmaku);
      if (
        this.keywordMatcher !== void 0 &&
        typeof danmaku === 'object' &&
        danmaku !== null &&
        typeof danmaku.danmu === 'string'
      ) {
        const triggers: IKeywordTrigger[] = this.keywordMatcher.match(
          danmaku.danmu
        );
        for (const trigger of triggers) {
          const payload: IKeywordEvent = {
            keyword: trigger.keyword,
            action: trigger.action,
            danmaku
          };
          this.pluginRuntime.interceptListen({
            source: 'keyword',
            event: trigger.action,
            data: payload
          });
        }
      }
    }
    return super.emit(
      eventName,
      intercepted.data,
      intercepted.suppressed,
      intercepted.override
    );
  }

  private isBlocked(eventName: ELiveEvent, data: unknown): boolean {
    if (
      this.blacklist === void 0 ||
      typeof data !== 'object' ||
      data === null
    ) {
      return false;
    }
    const payload: Record<string, unknown> = data as Record<string, unknown>;
    if (
      typeof payload.uname === 'string' &&
      this.blacklist.isUserBlocked(payload.uname)
    ) {
      return true;
    }
    if (
      eventName === ELiveEvent.SEND_DANMAKU &&
      typeof payload.danmu === 'string' &&
      this.blacklist.isDanmakuBlocked(payload.danmu)
    ) {
      return true;
    }
    return false;
  }
}

export default BiliBiliService;
