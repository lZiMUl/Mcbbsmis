import type { ISendDanmaku } from './ISendDanmaku';

export interface IKeywordEvent {
  keyword: string;
  action: string;
  danmaku: ISendDanmaku;
}
