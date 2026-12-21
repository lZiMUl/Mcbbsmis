import type BiliSender from 'bili-sender';

import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { ICommandResult } from '../../interfaces/ICommandResult';
import type { IInterceptedSend } from '../../interfaces/IInterceptedSend';
import PluginRuntimeService from '../pluginRuntimeService';
import { handleConfigCommand } from './configCommandHandler';
import { handleKeywordCommand } from './keywordCommandHandler';
import { handlePluginCommand } from './pluginCommandHandler';

export function handleChatCommand(
  { command, content }: ICommandResult,
  bili: BiliSender,
  context: IChatCommandContext
): void {
  switch (command) {
    case 'help':
      {
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#57')}`);
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#58')}`);
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#43')}`);
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#59')}`);
        context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#35')}`);
      }
      break;
    case 'send':
      {
        const message: string = (
          context.resourcePack
            ? content?.replace(/[\uEF00-\uEF51]/g, (code: string): string =>
                Config.EMOJIS.getNameByCode(code)
              )
            : content
        ) as string;
        const intercepted: IInterceptedSend =
          PluginRuntimeService.getInstance().interceptSend({
            target: 'danmaku',
            content: message
          });
        if (!intercepted.cancelled) {
          bili?.send(intercepted.content);
        }
      }
      break;

    case 'config': {
      handleConfigCommand(content, context);
      break;
    }

    case 'keyword': {
      handleKeywordCommand(content ?? '', context);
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
