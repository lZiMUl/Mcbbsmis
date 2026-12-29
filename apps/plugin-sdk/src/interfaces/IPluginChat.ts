export interface IPluginChat {
  /**
   * Sends a message to the Minecraft game chat bar through the send
   * interceptors with the hardcoded Mcbbsmis prefix. The message content is
   * sent as `Plugin <name>: <message>`. Resolves to false when the send is
   * cancelled, the plugin owner is inactive, or no Minecraft connection is
   * available.
   */
  send: (message: string) => Promise<boolean>;
}
