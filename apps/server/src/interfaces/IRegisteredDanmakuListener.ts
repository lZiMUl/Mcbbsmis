import type { TDanmakuListener } from '../types/TDanmakuListener';

export interface IRegisteredDanmakuListener {
  owner: string;
  listener: TDanmakuListener;
}
