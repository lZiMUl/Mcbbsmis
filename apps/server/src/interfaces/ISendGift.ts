import type { IUserBase } from './IUserBase';

export interface ISendGift extends IUserBase {
  action: string;
  giftName: string;
  num: number;
}
