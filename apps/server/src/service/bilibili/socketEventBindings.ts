import type EventEmitter from 'node:events';
import {
  DANMU_MSG,
  KeepLiveWS,
  LIKE_INFO_V3_CLICK,
  Message,
  ONLINE_RANK_COUNT,
  SEND_GIFT,
  WATCHED_CHANGE
} from 'tiny-bilibili-ws';

import { ELiveEvent } from '../../enums/ELiveEvent';
import type { IInteractWordV2MessageData } from '../../interfaces/IInteractWordV2MessageData';
import type InteractWordDecoder from './interactWordDecoder';

export function bindBiliSocketEvents(
  socket: KeepLiveWS,
  emitter: EventEmitter,
  decoder: InteractWordDecoder
): void {
  socket.addListener(
    'msg',
    ({ data }: Message<IInteractWordV2MessageData>): void => {
      switch (data.cmd) {
        case 'INTERACT_WORD_V2': {
          const { msgType, uname } = decoder.decode(data.data.pb);

          switch (msgType) {
            case 'MSG_ENTER_ROOM':
              {
                emitter.emit(ELiveEvent.USER_JOIN, { uname });
              }
              break;

            case 'MSG_FOLLOW':
              {
                emitter.emit(ELiveEvent.USER_FOLLOW, { uname });
              }
              break;
            case 'MSG_SHARE_ROOM':
              {
                emitter.emit(ELiveEvent.USER_SHARE, { uname });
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
      emitter.emit(ELiveEvent.VIEW_COUNT, { num });
    }
  );
  socket.addListener(
    'ONLINE_RANK_COUNT',
    ({
      data: {
        data: { count }
      }
    }: Message<ONLINE_RANK_COUNT>): void => {
      emitter.emit(ELiveEvent.ONLINE_COUNT, { count });
    }
  );
  socket.addListener(
    'LIKE_INFO_V3_CLICK',
    ({
      data: {
        data: { uname, like_text }
      }
    }: Message<LIKE_INFO_V3_CLICK>): void => {
      emitter.emit(ELiveEvent.USER_LIKE, {
        uname,
        like_text
      });
    }
  );

  socket.addListener('DANMU_MSG', ({ data }: Message<DANMU_MSG>): void => {
    emitter.emit(ELiveEvent.SEND_DANMAKU, {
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
      emitter.emit(ELiveEvent.SEND_GIFT, {
        uname,
        action,
        giftName,
        num
      });
    }
  );
}
