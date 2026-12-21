import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import BlacklistService from '../blacklistService';
import { getErrorMessage } from '../plugin/pluginError';

function formatMessage(key: string, ...values: Array<string | number>): string {
  let message: string = Config.LANGUAGE.translate(key);
  for (const value of values) {
    message = message.replace('%s', String(value));
  }
  return message;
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

export function handleConfigCommand(
  content: string | null,
  context: IChatCommandContext,
  service: BlacklistService = BlacklistService.getInstance()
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
      default: {
        sendMessage(context, '#43');
      }
    }
  } catch (error: unknown) {
    sendMessage(context, '#56', getErrorMessage(error));
  }
}
