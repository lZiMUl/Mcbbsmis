import type EventEmitter from 'node:events';
import { KeepLiveWS } from 'tiny-bilibili-ws';

import Config from '../../config';
import { ELiveEvent } from '../../enums/ELiveEvent';
import { formatMessage } from '../../utils/formatMessage';
import { LOGGER } from '../../utils/logger';
import type InteractWordDecoder from './interactWordDecoder';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getNestedRecord(
  payload: unknown,
  first: string,
  second: string
): Record<string, unknown> | undefined {
  if (!isRecord(payload)) {
    return void 0;
  }
  const outer: unknown = payload[first];
  if (!isRecord(outer)) {
    return void 0;
  }
  const inner: unknown = outer[second];
  return isRecord(inner) ? inner : void 0;
}

function safeHandler(
  eventName: string,
  handler: (payload: unknown) => void
): (payload: unknown) => void {
  return (payload: unknown): void => {
    try {
      handler(payload);
    } catch (error: unknown) {
      LOGGER.warn(
        { err: error },
        formatMessage(Config.LANGUAGE.translate('#121'), [eventName])
      );
    }
  };
}

export function bindBiliSocketEvents(
  socket: KeepLiveWS,
  emitter: EventEmitter,
  decoder: InteractWordDecoder
): void {
  socket.addListener(
    'msg',
    safeHandler('msg', (payload: unknown): void => {
      const data: unknown = isRecord(payload) ? payload.data : void 0;
      if (!isRecord(data) || data.cmd !== 'INTERACT_WORD_V2') {
        return;
      }
      const messageData: unknown = data.data;
      if (!isRecord(messageData) || typeof messageData.pb !== 'string') {
        return;
      }
      const { msgType, uname } = decoder.decode(messageData.pb);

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
    })
  );

  socket.addListener(
    'WATCHED_CHANGE',
    safeHandler('WATCHED_CHANGE', (payload: unknown): void => {
      const data: Record<string, unknown> | undefined = getNestedRecord(
        payload,
        'data',
        'data'
      );
      if (!data || typeof data.num !== 'number') {
        return;
      }
      emitter.emit(ELiveEvent.VIEW_COUNT, { num: data.num });
    })
  );
  socket.addListener(
    'ONLINE_RANK_COUNT',
    safeHandler('ONLINE_RANK_COUNT', (payload: unknown): void => {
      const data: Record<string, unknown> | undefined = getNestedRecord(
        payload,
        'data',
        'data'
      );
      if (!data || typeof data.count !== 'number') {
        return;
      }
      emitter.emit(ELiveEvent.ONLINE_COUNT, { count: data.count });
    })
  );
  socket.addListener(
    'LIKE_INFO_V3_CLICK',
    safeHandler('LIKE_INFO_V3_CLICK', (payload: unknown): void => {
      const data: Record<string, unknown> | undefined = getNestedRecord(
        payload,
        'data',
        'data'
      );
      if (
        !data ||
        typeof data.uname !== 'string' ||
        typeof data.like_text !== 'string'
      ) {
        return;
      }
      emitter.emit(ELiveEvent.USER_LIKE, {
        uname: data.uname,
        like_text: data.like_text
      });
    })
  );

  socket.addListener(
    'DANMU_MSG',
    safeHandler('DANMU_MSG', (payload: unknown): void => {
      const data: unknown = isRecord(payload) ? payload.data : void 0;
      if (!isRecord(data)) {
        return;
      }
      const info: unknown = data.info;
      const infoList: unknown[] = Array.isArray(info) ? info : [];
      const user: unknown = infoList.at(2);
      const userList: unknown[] = Array.isArray(user) ? user : [];
      const medal: unknown = infoList.at(3);
      const medalList: unknown[] = Array.isArray(medal) ? medal : [];
      const danmu: unknown = infoList.at(1);
      const uname: unknown = userList.at(1);
      const medalLevel: unknown = medalList.at(0);
      const medalName: unknown = medalList.at(1);

      emitter.emit(ELiveEvent.SEND_DANMAKU, {
        danmu: typeof danmu === 'string' ? danmu : void 0,
        uname: typeof uname === 'string' ? uname : void 0,
        medalStatus: medalList.length > 0,
        medalLevel: typeof medalLevel === 'number' ? medalLevel : void 0,
        medalName: typeof medalName === 'string' ? medalName : void 0
      });
    })
  );

  socket.addListener(
    'SEND_GIFT',
    safeHandler('SEND_GIFT', (payload: unknown): void => {
      const data: Record<string, unknown> | undefined = getNestedRecord(
        payload,
        'data',
        'data'
      );
      if (
        !data ||
        typeof data.uname !== 'string' ||
        typeof data.action !== 'string' ||
        typeof data.giftName !== 'string' ||
        typeof data.num !== 'number'
      ) {
        return;
      }
      emitter.emit(ELiveEvent.SEND_GIFT, {
        uname: data.uname,
        action: data.action,
        giftName: data.giftName,
        num: data.num
      });
    })
  );
}
