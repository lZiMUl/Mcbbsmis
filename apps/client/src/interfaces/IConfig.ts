interface IFeatureOptions {
  join: boolean;
  follow: boolean;
  share: boolean;
  view: boolean;
  online: boolean;
  like: boolean;
  danmaku: boolean;
  gift: boolean;
  resourcePack: boolean;
  geyser: boolean;
  floodgate: boolean;
}

interface IConfig {
  host: string;
  port: number;
  language: string;
  identifier: string;
  options: IFeatureOptions;
  bilibili: {
    roomid: number;
    username: string;
  };
  xbox: {
    username: string;
  };
}

export default IConfig;
