import { ELanguage } from '../enums/ELanguage';
import type { ICrossPlatformOptions } from './ICrossPlatformOptions';
import type { IListenEventOptions } from './IListenEventOptions';

export interface IOptionsGenerator
  extends IListenEventOptions, ICrossPlatformOptions {
  host: string;
  port: number;
  language: ELanguage;
  identifier: string;
  roomid: number;
  userid: number;
  username_bili: string;
  username_xbox: string;
  resourcePack: boolean;
  geyser: boolean;
  floodgate: boolean;
}
