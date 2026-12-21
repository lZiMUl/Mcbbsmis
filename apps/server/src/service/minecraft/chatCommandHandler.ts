import type BiliSender from 'bili-sender';

import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { ICommandResult } from '../../interfaces/ICommandResult';
import { handlePluginCommand } from './pluginCommandHandler';

export function handleChatCommand(
  { command, content }: ICommandResult,
  bili: BiliSender,
  context: IChatCommandContext
): void {
  switch (command) {
    case 'help':
      {
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#23')}`);
      }
      break;
    case 'send':
      {
        bili?.send(
          (context.resourcePack
            ? content?.replace(/[\uEF00-\uEF51]/g, (code: string): string =>
                Config.EMOJIS.getNameByCode(code)
              )
            : content) as string
        );
      }
      break;

    case 'config': {
      context.sendMessage(Config.LANGUAGE.translate('#-1'));
      break;
    }

    case 'plugin': {
      void handlePluginCommand(content, context);
      break;
    }

    default: {
      context.sendMessage(Config.LANGUAGE.translate('#20'));
    }
  }
}
