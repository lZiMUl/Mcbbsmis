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
    const info: unknown = data?.info;
    const infoList: unknown[] = Array.isArray(info) ? info : [];
    const user: unknown = infoList.at(2);
    const userList: unknown[] = Array.isArray(user) ? user : [];
    const medal: unknown = infoList.at(3);
    const medalList: unknown[] = Array.isArray(medal) ? medal : [];

    emitter.emit(ELiveEvent.SEND_DANMAKU, {
      danmu: infoList.at(1),
      uname: userList.at(1),
      medalStatus: medalList.length > 0,
      medalLevel: medalList.at(0),
      medalName: medalList.at(1)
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
