import EventEmitter from 'node:events';
import { createHash } from 'node:crypto';
import protobuf, { Type } from 'protobufjs';
import {
  DANMU_MSG,
  KeepLiveWS,
  LIKE_INFO_V3_CLICK,
  Message,
  ONLINE_RANK_COUNT,
  SEND_GIFT,
  // TODO Upgrade
  // SEND_GIFT_V2,
  WATCHED_CHANGE
} from 'tiny-bilibili-ws';

import { ELiveEvent } from '../enums/ELiveEvent';
import type { IInteractWordV2MessageData } from '../interfaces/IInteractWordV2MessageData';
import type { ISendGift } from '../interfaces/ISendGift';
import type { TGiftDebounceHandler } from '../types/TGiftDebounceHandler';
import Config from '../config';
import BaseUnit from '../utils/baseUtils';

class BiliBiliService extends EventEmitter {
  private static GiftHashMap: Map<string, TGiftDebounceHandler | number> =
    new Map<string, TGiftDebounceHandler | number>();
  private readonly InteractWordV2: Type = protobuf
    .loadSync(Config.PROTO_FILE_PATH)
    .lookupType('InteractWordV2');

  public constructor(socket: KeepLiveWS) {
    super();

    socket.addListener(
      'msg',
      ({ data }: Message<IInteractWordV2MessageData>): void => {
        switch (data.cmd) {
          case 'INTERACT_WORD_V2': {
            const { msgType, uname } = this.InteractWordV2?.decode(
              Buffer.from(data.data.pb, 'base64')
            ).toJSON() as {
              msgType: 'MSG_ENTER_ROOM' | 'MSG_FOLLOW' | 'MSG_SHARE_ROOM';
              uname: string;
            };

            switch (msgType) {
              case 'MSG_ENTER_ROOM':
                {
                  super.emit(ELiveEvent.USER_JOIN, { uname });
                }
                break;

              case 'MSG_FOLLOW':
                {
                  super.emit(ELiveEvent.USER_FOLLOW, { uname });
                }
                break;
              case 'MSG_SHARE_ROOM':
                {
                  super.emit(ELiveEvent.USER_SHARE, { uname });
                }
                break;
            }
          }
        }
      }
    );

    socket.addListener(
      'WATCHED_CHANGE',
      ({
        data: {
          data: { num }
        }
      }: Message<WATCHED_CHANGE>): void => {
        super.emit(ELiveEvent.VIEW_COUNT, { num });
      }
    );
    socket.addListener(
      'ONLINE_RANK_COUNT',
      ({
        data: {
          data: { count }
        }
      }: Message<ONLINE_RANK_COUNT>): void => {
        super.emit(ELiveEvent.ONLINE_COUNT, { count });
      }
    );
    socket.addListener(
      'LIKE_INFO_V3_CLICK',
      ({
        data: {
          data: { uname, like_text }
        }
      }: Message<LIKE_INFO_V3_CLICK>): void => {
        super.emit(ELiveEvent.USER_LIKE, {
          uname,
          like_text
        });
      }
    );
    socket.addListener('DANMU_MSG', ({ data }: Message<DANMU_MSG>): void => {
      super.emit(ELiveEvent.SEND_DANMAKU, {
        danmu: data.info.at(1),
        uname: data.info.at(2).at(1),
        medalStatus: Boolean<number | undefined>(data.info.at(3)?.length),
        medalLevel: data.info.at(3).at(0),
        medalName: data.info.at(3).at(1)
      });
    });

    socket.addListener(
      'SEND_GIFT',
      ({
        data: {
          data: { uname, action, giftName, num }
        }
      }: Message<SEND_GIFT>): void => {
        super.emit(ELiveEvent.SEND_GIFT, {
          uname,
          action,
          giftName,
          num
        });
      }
    );

    /* TODO Upgrade
    socket.addListener(
      'SEND_GIFT_V2',
      ({
        data: {
          data: { uname, action, gift_name, num }
        }
      }: Message<SEND_GIFT_V2>): void => {
        super.emit(ELiveEvent.SEND_GIFT, {
          uname,
          action,
          gift_name,
          num
        });
      }
    );
     */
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
    { uname, action, giftName, num }: T
  ): void {
    const key: string = createHash('MD5')
      .update(`${uname}|${action}|${giftName}|${num}`)
      .digest('hex');
    if (!BiliBiliService.GiftHashMap.has(key)) {
      BiliBiliService.GiftHashMap.set(
        key,
        BaseUnit.debounce<ISendGift>(
          ({ uname, action, giftName }: ISendGift): void => {
            const numValue: TGiftDebounceHandler | number | undefined =
              BiliBiliService.GiftHashMap.get(`${key}num`);
            cb({
              uname,
              action,
              giftName,
              num: typeof numValue === 'number' ? numValue : 0
            } as T);

            BiliBiliService.GiftHashMap.delete(key);
            BiliBiliService.GiftHashMap.delete(`${key}num`);
          },
          1.2
        )
      );
    }
    const currentNum: TGiftDebounceHandler | number | undefined =
      BiliBiliService.GiftHashMap.get(`${key}num`);
    BiliBiliService.GiftHashMap.set(
      `${key}num`,
      (typeof currentNum === 'number' ? currentNum : 0) + num
    );
    const handler: TGiftDebounceHandler | number | undefined =
      BiliBiliService.GiftHashMap.get(key);
    if (typeof handler === 'function') {
      handler({ uname, action, giftName, num });
    }
  }
}

export default BiliBiliService;
