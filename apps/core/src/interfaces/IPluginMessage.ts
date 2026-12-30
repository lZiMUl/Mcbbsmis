import type { IPluginChat } from './IPluginChat';
import type { IPluginDanmaku } from './IPluginDanmaku';

export interface IPluginMessage {
  danmaku: IPluginDanmaku;
  chat: IPluginChat;
}
