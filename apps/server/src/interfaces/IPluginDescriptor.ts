export interface IPluginDescriptor {
  name: string;
  description: string;
  version: number[];
  entry: string;
  rootPath: string;
  manifestPath: string;
  entryPath: string;
}
