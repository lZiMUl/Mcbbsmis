import type { TDanmakuListener } from '../types/TDanmakuListener';

export interface IPluginDanmaku {
  /**
   * Sends a danmaku through the send interceptors. Resolves to false when the
   * send is cancelled or dropped (inactive plugin owner, per-owner rate limit,
   * or a re-entrant call from inside a danmaku interceptor).
   */
  send: (message: string) => Promise<boolean>;
  on: (listener: TDanmakuListener) => () => void;
}
