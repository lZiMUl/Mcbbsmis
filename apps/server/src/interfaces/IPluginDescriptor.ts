export interface IPluginDescriptor {
  name: string;
  version: string;
  description: string;
  main: string;
  rootPath: string;
  manifestPath: string;
  entryPath: string;
}
