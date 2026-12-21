export interface IPluginDescriptor {
  name: string;
  description: string;
  version: number[];
  main: string;
  rootPath: string;
  manifestPath: string;
  entryPath: string;
}
