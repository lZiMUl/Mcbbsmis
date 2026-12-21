export interface IBlacklistFilter {
  isDanmakuBlocked(content: string): boolean;
  isUserBlocked(name: string): boolean;
}
