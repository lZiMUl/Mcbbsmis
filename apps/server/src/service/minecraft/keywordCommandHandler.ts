import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { IKeywordTrigger } from '../../interfaces/IKeywordTrigger';
import {
  colorizeCommandMessage,
  COMMAND_USAGE_SUFFIX_KEY,
  isCommandUsageMessage,
  withCommandLabel
} from '../../utils/commandMessage';
import KeywordService from '../keywordService';
import { getErrorMessage } from '../plugin/pluginError';

const KEYWORD_LABEL: string = 'Keyword';

function formatMessage(key: string, ...values: Array<string | number>): string {
  let message: string = Config.LANGUAGE.translate(key);
  if (isCommandUsageMessage(key)) {
    message = `${message}${Config.LANGUAGE.translate(COMMAND_USAGE_SUFFIX_KEY)}`;
  }
  return withCommandLabel(
    KEYWORD_LABEL,
    colorizeCommandMessage(key, message, values)
  );
}

function sendMessage(
  context: IChatCommandContext,
  key: string,
  ...values: Array<string | number>
): void {
  context.sendMessage(formatMessage(key, ...values));
}

export function handleKeywordCommand(
  content: string,
  context: IChatCommandContext,
  service: KeywordService = KeywordService.getInstance()
): void {
  const tokens: string[] = content
    .trim()
    .split(/\s+/)
    .filter((token: string): boolean => token.length > 0);
  const action: string = (tokens[0] ?? '').toLowerCase();

  try {
    switch (action) {
      case 'add': {
        const keyword: string = tokens[1] ?? '';
        const actionText: string = tokens.slice(2).join(' ').trim();
        if (keyword.length === 0 || actionText.length === 0) {
          sendMessage(context, '#59');
          break;
        }
        if (service.add(keyword, actionText)) {
          sendMessage(context, '#62', keyword, actionText);
        } else {
          sendMessage(context, '#63', keyword);
        }
        break;
      }
      case 'remove':
      case 'del':
      case 'delete': {
        const keyword: string = tokens.slice(1).join(' ').trim();
        if (keyword.length === 0) {
          sendMessage(context, '#59');
          break;
        }
        if (service.remove(keyword)) {
          sendMessage(context, '#64', keyword);
        } else {
          sendMessage(context, '#65', keyword);
        }
        break;
      }
      case 'list': {
        const list: IKeywordTrigger[] = service.list();
        if (list.length === 0) {
          sendMessage(context, '#60');
          break;
        }
        sendMessage(
          context,
          '#61',
          list.length,
          list
            .map(
              (item: IKeywordTrigger): string =>
                `${item.keyword} => ${item.action}`
            )
            .join(', ')
        );
        break;
      }
      default: {
        sendMessage(context, '#59');
      }
    }
  } catch (error: unknown) {
    sendMessage(context, '#66', getErrorMessage(error));
  }
}
