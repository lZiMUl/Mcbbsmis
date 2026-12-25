import type BiliSender from 'bili-sender';

import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { ICommandResult } from '../../interfaces/ICommandResult';
import AliasService from '../aliasService';
import PluginCommandService from '../pluginCommandService';
import { handleConfigCommand } from './configCommandHandler';
import { handleHelpCommand } from './helpCommandHandler';
import { handleKeywordCommand } from './keywordCommandHandler';
import { handlePluginCommand } from './pluginCommandHandler';
import { handleSendCommand } from './sendCommandHandler';

export function handleChatCommand(
  { command, content }: ICommandResult,
  bili: BiliSender,
  context: IChatCommandContext,
  commandService?: PluginCommandService
): void {
  const commands: PluginCommandService =
    commandService ?? PluginCommandService.getInstance();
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
      const aliasCommand: string | null =
        AliasService.getInstance().resolve(command);
      if (aliasCommand === 'help') {
        handleHelpCommand(context);
      } else if (aliasCommand === 'send') {
        handleSendCommand(content, bili, context);
      } else if (aliasCommand === 'config') {
        handleConfigCommand(content, context);
      } else if (aliasCommand === 'keyword') {
        handleKeywordCommand(content ?? '', context);
      } else if (aliasCommand === 'plugin') {
        void handlePluginCommand(content, context);
      } else if (command !== null && commands.has(command)) {
        void commands.execute(command, content, (message: string): void => {
          context.sendMessage(message);
        });
      } else {
        context.sendMessage(Config.LANGUAGE.translate('#20'));
      }
    }
  }
}
