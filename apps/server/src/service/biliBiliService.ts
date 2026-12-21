import EventEmitter from 'node:events';
import type { KeepLiveWS } from 'tiny-bilibili-ws';

import { ELiveEvent } from '../enums/ELiveEvent';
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

  public constructor(
    socket: KeepLiveWS,
    pluginRuntime: PluginRuntimeService = PluginRuntimeService.getInstance()
  ) {
    super();
    this.pluginRuntime = pluginRuntime;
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
    const intercepted: IInterceptedListen = this.pluginRuntime.interceptListen({
      source: 'bilibili',
      event: eventName,
      data: args.at(0)
    });
    if (intercepted.cancelled) {
      return false;
    }
    if (eventName === ELiveEvent.SEND_DANMAKU) {
      this.pluginRuntime.notifyDanmaku(intercepted.data as ISendDanmaku);
    }
    return super.emit(eventName, intercepted.data);
  }
}

export default BiliBiliService;
