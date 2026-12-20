interface IUserBase {
  uname: string;
}

type IUserJoin = IUserBase;

type IUserFollow = IUserBase;

type IUserShare = IUserBase;

interface IViewCount {
  num: number;
}

interface IOnlineCount {
  count: number;
}

type IUserLike = IUserBase;

interface ISendDanmaku extends IUserBase {
  danmu: string;
  medalStatus: boolean;
  medalLevel: number;
  medalName: string;
}

interface ISendGift extends IUserBase {
  action: string;
  giftName: string;
  num: number;
}

export type {
  IUserJoin,
  IUserFollow,
  IUserShare,
  IViewCount,
  IOnlineCount,
  IUserLike,
  ISendDanmaku,
  ISendGift
};
