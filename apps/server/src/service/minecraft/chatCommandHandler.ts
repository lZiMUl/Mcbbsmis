import type BiliSender from 'bili-sender';

import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { ICommandResult } from '../../interfaces/ICommandResult';
import { handleConfigCommand } from './configCommandHandler';
import { handleHelpCommand } from './helpCommandHandler';
import { handleKeywordCommand } from './keywordCommandHandler';
import { handlePluginCommand } from './pluginCommandHandler';
import { handleSendCommand } from './sendCommandHandler';

export function handleChatCommand(
  { command, content }: ICommandResult,
  bili: BiliSender,
  context: IChatCommandContext
): void {
  switch (command) {
    case 'help': {
      handleHelpCommand(context);
      break;
    }

    case 'send': {
      handleSendCommand(content, bili, context);
      break;
    }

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
