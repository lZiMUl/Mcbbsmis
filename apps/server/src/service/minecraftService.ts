import { WebSocket } from 'ws';
import type BiliSender from 'bili-sender';
import Config from '../config';
import type { ICommandResult } from '../interfaces/ICommandResult';
import type { IEventResult } from '../interfaces/IEventResult';
import { handleChatCommand } from './minecraft/chatCommandHandler';
import { parseCommand } from './minecraft/commandParser';
import {
  createCommandPacket,
  createSubscribePacket
} from './minecraft/packetFactory';

class MinecraftService {
  private readonly identifier: string = Config.get('global', 'identifier');
  private readonly identifierRegExp: RegExp = new RegExp(
    '^(.)(\\S+)(?:\\s(.*))?$',
    'im'
  );
  private player: string = Config.get('xbox', 'username');
  private readonly resourcePack: boolean = Config.get('xbox', 'resourcePack');
  private geyserSupport: boolean = Config.get('crossPlatform', 'geyser');
  private floodgateSupport: boolean = Config.get('crossPlatform', 'floodgate');
  private socket: WebSocket;

  public constructor(socket: InstanceType<typeof WebSocket>) {
    this.socket = socket;
    this.subscribe('PlayerMessage');
  }

  public parseCommand(message: string): ICommandResult {
    return parseCommand(message, this.identifierRegExp);
  }

  public subscribe(eventName: string): void {
    this.socket.send(createSubscribePacket(eventName));
  }

  public sendActionBar(content: string): void {
    this.sendCommand(`title ${this.player} actionbar ${content}`);
  }

  public sendMessage(content: string): void {
    this.sendCommand(
      `tellraw ${this.player} ${JSON.stringify({
        rawtext: [
          { text: '§l§o§b(§l§o§3Mcbbsmis§l§o§b) §f' },
          { text: content }
        ]
      })}`
    );
  }

  public sendCommand(content: string): void {
    const commandLine: string = `/${content.replace(new RegExp('^/', 'im'), '')}`;
    const packetCommandLine: string =
      this.geyserSupport && this.player.charAt(0) === '.'
        ? commandLine.replaceAll('§', '&')
        : commandLine;
    this.socket.send(createCommandPacket(packetCommandLine, Config.APP_UUID));
    if (
      this.geyserSupport &&
      this.floodgateSupport &&
      this.player.charAt(0) !== '.'
    ) {
      this.player = `.${Config.get('xbox', 'username')}`;
    }
  }

  public parseEventResult(rawData: string, bili: BiliSender): void {
    const {
      body: { message, sender, type }
    }: IEventResult = JSON.parse(rawData);

    switch (type) {
      case 'chat':
        {
          if (sender === this.player) {
            const result: ICommandResult = this.parseCommand(message);
            if (result.identifier === this.identifier) {
              handleChatCommand(result, bili, {
                resourcePack: this.resourcePack,
                sendMessage: (content: string): void =>
                  this.sendMessage(content)
              });
            }
          }
        }
        break;
    }
  }
}

export default MinecraftService;
