import EventEmitter from 'node:events';
import type { KeepLiveWS } from 'tiny-bilibili-ws';

import { ELiveEvent } from '../enums/ELiveEvent';
import type { ISendGift } from '../interfaces/ISendGift';
import GiftDebouncer from './bilibili/giftDebouncer';
import InteractWordDecoder from './bilibili/interactWordDecoder';
import { bindBiliSocketEvents } from './bilibili/socketEventBindings';

class BiliBiliService extends EventEmitter {
  private readonly giftDebouncer: GiftDebouncer = new GiftDebouncer();

  public constructor(socket: KeepLiveWS) {
    super();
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
}

export default BiliBiliService;
