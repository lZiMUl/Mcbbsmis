export interface IPluginDescriptor {
  name: string;
  description: string;
  version: number[];
  entra: string;
  rootPath: string;
  manifestPath: string;
  entryPath: string;
}
