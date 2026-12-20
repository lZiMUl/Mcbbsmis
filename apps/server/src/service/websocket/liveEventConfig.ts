import Config from '../../config';
import type { ILiveEventMessages } from '../../interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../../interfaces/IListenEventOptions';

export function createLiveEventMessages(): ILiveEventMessages {
  return {
    loading: Config.LANGUAGE.translate('#24'),
    join: Config.LANGUAGE.translate('#27'),
    follow: Config.LANGUAGE.translate('#28'),
    share: Config.LANGUAGE.translate('#29'),
    view: Config.LANGUAGE.translate('#25'),
    online: Config.LANGUAGE.translate('#26'),
    like: Config.LANGUAGE.translate('#30')
  };
}

export function createListenEventOptions(): IListenEventOptions {
  return {
    join: Config.get('options', 'join'),
    follow: Config.get('options', 'follow'),
    share: Config.get('options', 'share'),
    view: Config.get('options', 'view'),
    online: Config.get('options', 'online'),
    like: Config.get('options', 'like'),
    danmaku: Config.get('options', 'danmaku'),
    gift: Config.get('options', 'gift')
  };
}
