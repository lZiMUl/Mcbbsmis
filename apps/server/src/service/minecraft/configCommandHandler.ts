import Config from '../../config';
import { EAliasAddResult } from '../../enums/EAliasAddResult';
import type { IAliasEntry } from '../../interfaces/IAliasEntry';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import {
  colorizeCommandMessage,
  COMMAND_USAGE_SUFFIX_KEY,
  isCommandUsageMessage
} from '../../utils/commandMessage';
import AliasService from '../aliasService';
import BlacklistService from '../blacklistService';
import { getErrorMessage } from '../plugin/pluginError';

function formatMessage(key: string, ...values: Array<string | number>): string {
  let message: string = Config.LANGUAGE.translate(key);
  for (const value of values) {
    message = message.replace('%s', String(value));
  }
  if (isCommandUsageMessage(key)) {
    message = `${message}${Config.LANGUAGE.translate(COMMAND_USAGE_SUFFIX_KEY)}`;
  }
  return colorizeCommandMessage(key, message);
}

function sendMessage(
  context: IChatCommandContext,
  key: string,
  ...values: Array<string | number>
): void {
  context.sendMessage(formatMessage(key, ...values));
}

function handleDanmakuCommand(
  action: string,
  value: string,
  context: IChatCommandContext,
  service: BlacklistService
): void {
  switch (action) {
    case 'list': {
      const values: string[] = service.listDanmaku();
      if (values.length === 0) {
        sendMessage(context, '#44');
        break;
      }
      sendMessage(context, '#45', values.length, values.join(', '));
      break;
    }
    case 'add': {
      if (value.length === 0) {
        sendMessage(context, '#43');
        break;
      }
      if (service.addDanmaku(value)) {
        sendMessage(context, '#48', value);
      } else {
        sendMessage(context, '#49', value);
      }
      break;
    }
    case 'remove':
    case 'del':
    case 'delete': {
      if (value.length === 0) {
        sendMessage(context, '#43');
        break;
      }
      if (service.removeDanmaku(value)) {
        sendMessage(context, '#50', value);
      } else {
        sendMessage(context, '#51', value);
      }
      break;
    }
    default: {
      sendMessage(context, '#43');
    }
  }
}

function handleUserCommand(
  action: string,
  value: string,
  context: IChatCommandContext,
  service: BlacklistService
): void {
  switch (action) {
    case 'list': {
      const values: string[] = service.listUsers();
      if (values.length === 0) {
        sendMessage(context, '#46');
        break;
      }
      sendMessage(context, '#47', values.length, values.join(', '));
      break;
    }
    case 'add': {
      if (value.length === 0) {
        sendMessage(context, '#43');
        break;
      }
      if (service.addUser(value)) {
        sendMessage(context, '#52', value);
      } else {
        sendMessage(context, '#53', value);
      }
      break;
    }
    case 'remove':
    case 'del':
    case 'delete': {
      if (value.length === 0) {
        sendMessage(context, '#43');
        break;
      }
      if (service.removeUser(value)) {
        sendMessage(context, '#54', value);
      } else {
        sendMessage(context, '#55', value);
      }
      break;
    }
    default: {
      sendMessage(context, '#43');
    }
  }
}

function handleAliasCommand(
  action: string,
  value: string,
  context: IChatCommandContext,
  service: AliasService
): void {
  switch (action) {
    case 'list': {
      const values: IAliasEntry[] = service.list();
      if (values.length === 0) {
        sendMessage(context, '#68');
        break;
      }
      sendMessage(
        context,
        '#69',
        values.length,
        values
          .map(
            (item: IAliasEntry): string => `${item.alias} => ${item.command}`
          )
          .join(', ')
      );
      break;
    }
    case 'add': {
      const parts: string[] = value
        .trim()
        .split(/\s+/)
        .filter((part: string): boolean => part.length > 0);
      const command: string = parts[0] ?? '';
      const alias: string = parts[1] ?? '';
      if (command.length === 0 || alias.length === 0) {
        sendMessage(context, '#67');
        break;
      }
      switch (service.add(command, alias)) {
        case EAliasAddResult.ADDED: {
          sendMessage(context, '#70', alias, command);
          break;
        }
        case EAliasAddResult.DUPLICATE: {
          sendMessage(context, '#71', alias);
          break;
        }
        case EAliasAddResult.UNKNOWN_COMMAND: {
          sendMessage(context, '#74', command);
          break;
        }
        case EAliasAddResult.RESERVED: {
          sendMessage(context, '#75', alias);
          break;
        }
        case EAliasAddResult.LIMIT_REACHED: {
          sendMessage(context, '#77', AliasService.MAX_ALIASES);
          break;
        }
        default: {
          sendMessage(context, '#67');
        }
      }
      break;
    }
    case 'remove': {
      const alias: string = value.trim();
      if (alias.length === 0) {
        sendMessage(context, '#67');
        break;
      }
      if (service.remove(alias)) {
        sendMessage(context, '#72', alias);
      } else {
        sendMessage(context, '#73', alias);
      }
      break;
    }
    default: {
      sendMessage(context, '#67');
    }
  }
}

export function handleConfigCommand(
  content: string | null,
  context: IChatCommandContext,
  service: BlacklistService = BlacklistService.getInstance(),
  aliasService: AliasService = AliasService.getInstance()
): void {
  const tokens: string[] = (content ?? '')
    .trim()
    .split(/\s+/)
    .filter((token: string): boolean => token.length > 0);
  const category: string = tokens[0]?.toLowerCase() ?? '';
  const action: string = tokens[1]?.toLowerCase() ?? '';
  const value: string = tokens.slice(2).join(' ').trim();

  try {
    switch (category) {
      case 'danmaku':
      case 'danmu': {
        handleDanmakuCommand(action, value, context, service);
        break;
      }
      case 'user':
      case 'users': {
        handleUserCommand(action, value, context, service);
        break;
      }
      case 'alias':
      case 'aliases': {
        handleAliasCommand(action, value, context, aliasService);
        break;
      }
      default: {
        sendMessage(context, '#43');
      }
    }
  } catch (error: unknown) {
    sendMessage(context, '#56', getErrorMessage(error));
  }
}
