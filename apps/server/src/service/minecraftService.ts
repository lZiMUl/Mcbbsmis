import { WebSocket } from 'ws';
import BiliSender from 'bili-sender';
import Config from '../config';
import type { ICommandResult } from '../interfaces/ICommandResult';
import type { IEventResult } from '../interfaces/IEventResult';
import { faker } from '@faker-js/faker';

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
    const data: RegExpMatchArray | null = message.match(this.identifierRegExp);
    return {
      identifier: data?.at(1) ?? null,
      command: data?.at(2) ?? null,
      content: data?.at(3) ?? null
    };
  }

  public subscribe(eventName: string): void {
    this.socket.send(
      JSON.stringify({
        body: {
          eventName
        },
        header: {
          requestId: faker.string.uuid(),
          messagePurpose: 'subscribe',
          version: 1,
          messageType: 'commandRequest'
        }
      })
    );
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
    this.socket.send(
      JSON.stringify({
        body: {
          origin: {
            type: 'player'
          },
          commandLine:
            this.geyserSupport && this.player.charAt(0) === '.'
              ? commandLine.replaceAll('§', '&')
              : commandLine,
          version: 1
        },
        header: {
          requestId: Config.APP_UUID,
          messagePurpose: 'commandRequest',
          version: 1,
          messageType: 'commandRequest'
        }
      })
    );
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
            const { identifier, command, content }: ICommandResult =
              this.parseCommand(message);
            if (identifier === this.identifier) {
              switch (command) {
                case 'help':
                  {
                    this.sendMessage(
                      `§9Helper §a${Config.LANGUAGE.translate('#23')}`
                    );
                  }
                  break;
                case 'send':
                  {
                    bili?.send(
                      (this.resourcePack
                        ? content?.replace(
                            /[\uEF00-\uEF51]/g,
                            (code: string): string =>
                              Config.EMOJIS.getNameByCode(code)
                          )
                        : content) as string
                    );
                  }
                  break;

                case 'config': {
                  this.sendMessage(Config.LANGUAGE.translate('#-1'));
                  break;
                }

                default: {
                  this.sendMessage(Config.LANGUAGE.translate('#20'));
                }
              }
            }
          }
        }
        break;
    }
  }
}

export default MinecraftService;
