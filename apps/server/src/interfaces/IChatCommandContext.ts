export interface IChatCommandContext {
  resourcePack: boolean;
  sendMessage: (content: string) => void;
}
