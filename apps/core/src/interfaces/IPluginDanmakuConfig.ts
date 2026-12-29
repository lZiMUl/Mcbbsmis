export interface IPluginDanmakuConfig {
  list(): string[];
  add(content: string): boolean;
  remove(content: string): boolean;
  isBlocked(content: string): boolean;
}
