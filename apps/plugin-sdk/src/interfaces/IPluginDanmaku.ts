import type { TDanmakuListener } from '../types/TDanmakuListener';

export interface IPluginDanmaku {
  send: (message: string) => Promise<boolean>;
  on: (listener: TDanmakuListener) => () => void;
}
