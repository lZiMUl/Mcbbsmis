export interface IPluginConfigStore {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  has(key: string): boolean;
  delete(key: string): boolean;
  all(): Record<string, unknown>;
}
