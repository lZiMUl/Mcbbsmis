import { WebSocket } from 'ws';
import type BiliSender from 'bili-sender';
import Config from '../config';
import { EMinecraftColor } from '../enums/EMinecraftColor';
import { EMinecraftFormat } from '../enums/EMinecraftFormat';
import type { ICommandResult } from '../interfaces/ICommandResult';
import type { IEventResult } from '../interfaces/IEventResult';
import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../interfaces/IInterceptedSend';
import {
  colorizeMinecraftText,
  MINECRAFT_SECTION_SIGN,
  minecraftColor,
  minecraftFormats
} from '../utils/minecraftColor';
import { handleChatCommand } from './minecraft/chatCommandHandler';
import { parseCommand } from './minecraft/commandParser';
import {
  createCommandPacket,
  createSubscribePacket
} from './minecraft/packetFactory';
import PluginRuntimeService from './pluginRuntimeService';

const PREFIX_FORMATS: ReadonlyArray<EMinecraftFormat> = [
  EMinecraftFormat.BOLD,
  EMinecraftFormat.ITALIC
];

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
  private readonly pluginRuntime: PluginRuntimeService;

  public constructor(
    socket: InstanceType<typeof WebSocket>,
    pluginRuntime: PluginRuntimeService = PluginRuntimeService.getInstance()
  ) {
    this.socket = socket;
    this.pluginRuntime = pluginRuntime;
    this.subscribe('PlayerMessage');
  }

  public parseCommand(message: string): ICommandResult {
    return parseCommand(message, this.identifierRegExp);
  }

  public subscribe(eventName: string): void {
    this.socket.send(createSubscribePacket(eventName));
  }

  public sendActionBar(content: string): void {
    const intercepted: IInterceptedSend = this.pluginRuntime.interceptSend({
      target: 'actionBar',
      content
    });
    if (intercepted.cancelled) {
      return;
    }
    this.sendCommandRaw(
      `title ${this.player} actionbar ${colorizeMinecraftText(intercepted.content)}`
    );
  }

  public sendMessage(content: string): void {
    const intercepted: IInterceptedSend = this.pluginRuntime.interceptSend({
      target: 'message',
      content
    });
    if (intercepted.cancelled) {
      return;
    }
    const prefix: string = `${minecraftFormats(PREFIX_FORMATS)}${minecraftColor(
      EMinecraftColor.AQUA
    )}(${minecraftFormats(PREFIX_FORMATS)}${minecraftColor(
      EMinecraftColor.DARK_AQUA
    )}Mcbbsmis${minecraftFormats(PREFIX_FORMATS)}${minecraftColor(
      EMinecraftColor.AQUA
    )}) ${minecraftColor(EMinecraftColor.WHITE)}`;
    this.sendCommandRaw(
      `tellraw ${this.player} ${JSON.stringify({
        rawtext: [
          { text: prefix },
          { text: colorizeMinecraftText(intercepted.content) }
        ]
      })}`
    );
  }

  public sendCommand(content: string): void {
    const intercepted: IInterceptedSend = this.pluginRuntime.interceptSend({
      target: 'command',
      content
    });
    if (intercepted.cancelled) {
      return;
    }
    this.sendCommandRaw(intercepted.content);
  }

  private sendCommandRaw(content: string): void {
    const commandLine: string = `/${content.replace(new RegExp('^/', 'im'), '')}`;
    const packetCommandLine: string =
      this.geyserSupport && this.player.charAt(0) === '.'
        ? commandLine.replaceAll(MINECRAFT_SECTION_SIGN, '&')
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
          const intercepted: IInterceptedListen =
            this.pluginRuntime.interceptListen({
              source: 'minecraft',
              event: 'chat',
              data: { message, sender, type }
            });
          if (intercepted.cancelled) {
            break;
          }
          const body: IEventResult['body'] =
            intercepted.data as IEventResult['body'];
          if (body.sender === this.player) {
            const result: ICommandResult = this.parseCommand(body.message);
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
