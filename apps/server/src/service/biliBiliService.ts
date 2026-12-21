import EventEmitter from 'node:events';
import type { KeepLiveWS } from 'tiny-bilibili-ws';

import { ELiveEvent } from '../enums/ELiveEvent';
import type { IBlacklistFilter } from '../interfaces/IBlacklistFilter';
import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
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

  public constructor(
    socket: KeepLiveWS,
    pluginRuntime: PluginRuntimeService = PluginRuntimeService.getInstance(),
    blacklist?: IBlacklistFilter
  ) {
    super();
    this.pluginRuntime = pluginRuntime;
    this.blacklist = blacklist;
    bindBiliSocketEvents(socket, this, new InteractWordDecoder());
  }

  public addService<T>(
    event: ELiveEvent,
    cb: (data: T) => void,
    status: boolean = false
  ): void {
    if (status) {
      super.addListener(event, cb);
    }
  }

  public giftDebounce<T extends ISendGift>(
    cb: ({ uname, action, giftName, num }: T) => void,
    data: T
  ): void {
    this.giftDebouncer.debounce<T>(cb, data);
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
    if (intercepted.cancelled) {
      return false;
    }
    if (eventName === ELiveEvent.SEND_DANMAKU) {
      this.pluginRuntime.notifyDanmaku(intercepted.data as ISendDanmaku);
    }
    return super.emit(eventName, intercepted.data);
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
