import { WebSocket } from 'ws';
import type BiliSender from 'bili-sender';
import Config from '../config';
import { EMinecraftColor } from '../enums/EMinecraftColor';
import { EMinecraftFormat } from '../enums/EMinecraftFormat';
import type { ICommandResult } from '../interfaces/ICommandResult';
import type { IEventResult } from '../interfaces/IEventResult';
import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../interfaces/IInterceptedSend';
import { LOGGER } from '../utils/logger';
import {
  colorizeMinecraftText,
  MINECRAFT_SECTION_SIGN,
  minecraftFormats,
  minecraftTemplate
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

const PREFIX_STYLE: string = minecraftFormats(PREFIX_FORMATS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEventResultBody(value: unknown): value is IEventResult['body'] {
  return (
    isRecord(value) &&
    typeof value.message === 'string' &&
    typeof value.sender === 'string' &&
    value.type === 'chat'
  );
}

function isIgnorableEventBody(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  if (typeof value.type === 'string' && value.type !== 'chat') {
    return true;
  }
  if (
    typeof value.statusCode === 'number' &&
    typeof value.statusMessage === 'string'
  ) {
    return true;
  }
  return (
    typeof value.statusCode === 'number' &&
    typeof value.message === 'string' &&
    Array.isArray(value.recipient) &&
    value.recipient.every(
      (entry: unknown): boolean => typeof entry === 'string'
    )
  );
}

class MinecraftService {
  private readonly identifier: string = Config.get('global', 'identifier');
  private readonly identifierRegExp: RegExp = new RegExp(
    '^(.)(\\S+)(?:\\s(.*))?$',
    'im'
  );
  private readonly configuredPlayer: string = Config.get('xbox', 'username');
  private readonly resourcePack: boolean = Config.get('xbox', 'resourcePack');
  private readonly geyserSupport: boolean = Config.get(
    'crossPlatform',
    'geyser'
  );
  private readonly floodgateSupport: boolean = Config.get(
    'crossPlatform',
    'floodgate'
  );
  private readonly player: string = this.derivePlayerName();
  private readonly playerNames: ReadonlySet<string> = this.derivePlayerNames();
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

  public sendMessage(content: string): boolean {
    const intercepted: IInterceptedSend = this.pluginRuntime.interceptSend({
      target: 'message',
      content
    });
    if (intercepted.cancelled) {
      return false;
    }
    const prefix: string = minecraftTemplate(
      `${PREFIX_STYLE}%c(${PREFIX_STYLE}%cMcbbsmis${PREFIX_STYLE}%c) %c`,
      EMinecraftColor.AQUA,
      EMinecraftColor.DARK_AQUA,
      EMinecraftColor.AQUA,
      EMinecraftColor.WHITE
    );
    this.sendCommandRaw(
      `tellraw ${this.player} ${JSON.stringify({
        rawtext: [
          { text: prefix },
          { text: colorizeMinecraftText(intercepted.content) }
        ]
      })}`
    );
    return true;
  }

  public sendPluginMessage(content: string): boolean {
    const intercepted: IInterceptedSend = this.pluginRuntime.interceptSend({
      target: 'message',
      content
    });
    if (intercepted.cancelled) {
      return false;
    }
    const prefix: string = minecraftTemplate(
      `${PREFIX_STYLE}%c(${PREFIX_STYLE}%cMcbbsmis${PREFIX_STYLE}%c) `,
      EMinecraftColor.AQUA,
      EMinecraftColor.DARK_AQUA,
      EMinecraftColor.AQUA
    );
    this.sendCommandRaw(
      `tellraw ${this.player} ${JSON.stringify({
        rawtext: [{ text: `${prefix}${intercepted.content}` }]
      })}`
    );
    return true;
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

  private derivePlayerName(): string {
    if (
      this.geyserSupport &&
      this.floodgateSupport &&
      this.configuredPlayer.charAt(0) !== '.'
    ) {
      return `.${this.configuredPlayer}`;
    }
    return this.configuredPlayer;
  }

  private derivePlayerNames(): ReadonlySet<string> {
    const names: Set<string> = new Set([this.player, this.configuredPlayer]);
    if (this.configuredPlayer.charAt(0) !== '.') {
      names.add(`.${this.configuredPlayer}`);
    }
    return names;
  }

  private sendCommandRaw(content: string): void {
    const commandLine: string = `/${content.replace(new RegExp('^/', 'im'), '')}`;
    const packetCommandLine: string =
      this.geyserSupport && this.player.charAt(0) === '.'
        ? commandLine.replaceAll(MINECRAFT_SECTION_SIGN, '&')
        : commandLine;
    this.socket.send(createCommandPacket(packetCommandLine, Config.APP_UUID));
  }

  public parseEventResult(rawData: string, bili: BiliSender): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch (error: unknown) {
      LOGGER.warn({ err: error }, Config.LANGUAGE.translate('122'));
      return;
    }

    if (!isRecord(parsed)) {
      LOGGER.warn(Config.LANGUAGE.translate('123'));
      return;
    }

    const body: unknown = parsed.body;
    if (!isEventResultBody(body)) {
      if (!isIgnorableEventBody(body)) {
        LOGGER.warn({ body }, Config.LANGUAGE.translate('124'));
      }
      return;
    }

    const { message, sender, type } = body;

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
          const interceptedBody: unknown = intercepted.data;
          if (!isEventResultBody(interceptedBody)) {
            LOGGER.warn(Config.LANGUAGE.translate('125'));
            break;
          }
          if (this.playerNames.has(interceptedBody.sender)) {
            const result: ICommandResult = this.parseCommand(
              interceptedBody.message
            );
            if (result.identifier === this.identifier) {
              handleChatCommand(result, bili, {
                resourcePack: this.resourcePack,
                sendMessage: (content: string): void => {
                  this.sendMessage(content);
                }
              });
            }
          }
        }
        break;
    }
  }
}

export default MinecraftService;
