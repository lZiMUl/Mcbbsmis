import { ELanguage } from '../enums/ELanguage';

export interface IConfigurationTemplate {
  host: string;
  port: number;
  language: ELanguage;
  identifier: string;
  join: boolean;
  follow: boolean;
  share: boolean;
  view: boolean;
  online: boolean;
  like: boolean;
  danmaku: boolean;
  gift: boolean;
  roomid: number;
  userid: number;
  username_bili: string;
  username_xbox: string;
  resourcePack: boolean;
  geyser: boolean;
  floodgate: boolean;
}
