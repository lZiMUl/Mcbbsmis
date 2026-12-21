export interface IPluginUserConfig {
  list(): string[];
  add(name: string): boolean;
  remove(name: string): boolean;
  isBlocked(name: string): boolean;
}
