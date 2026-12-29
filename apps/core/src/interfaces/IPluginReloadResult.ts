export interface IPluginReloadResult {
  total: number;
  loaded: number;
  disabled: number;
  failed: number;
  errors: string[];
}
