export interface IMinecraftSender {
  sendMessage: (content: string) => boolean;
  sendPluginMessage: (content: string) => boolean;
}
