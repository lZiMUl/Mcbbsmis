import type { IUserBase } from './IUserBase';

export interface ISendDanmaku extends IUserBase {
  danmu: string;
  medalStatus: boolean;
  medalLevel: number;
  medalName: string;
}
