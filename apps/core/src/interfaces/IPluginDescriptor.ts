export interface IPluginDescriptor {
  id: string;
  name: string;
  description: string;
  version: number[];
  entry: string;
  rootPath: string;
  manifestPath: string;
  entryPath: string;
}
