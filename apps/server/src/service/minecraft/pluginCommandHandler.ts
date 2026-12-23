import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { IPluginRecord } from '../../interfaces/IPluginRecord';
import type { IPluginReloadResult } from '../../interfaces/IPluginReloadResult';
import {
  colorizeCommandMessage,
  COMMAND_USAGE_SUFFIX_KEY,
  isCommandUsageMessage,
  withCommandLabel
} from '../../utils/commandMessage';
import PluginLoaderService from '../pluginLoaderService';
import { getErrorMessage } from '../plugin/pluginError';

const PLUGIN_LABEL: string = 'Plugin';

function formatMessage(key: string, ...values: Array<string | number>): string {
  let message: string = Config.LANGUAGE.translate(key);
  if (isCommandUsageMessage(key)) {
    message = `${message}${Config.LANGUAGE.translate(COMMAND_USAGE_SUFFIX_KEY)}`;
  }
  return withCommandLabel(
    PLUGIN_LABEL,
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

function formatVersion(version: number[]): string {
  return version.join('.');
}

function formatPlugin(plugin: IPluginRecord): string {
  const status: string = plugin.error
    ? `${plugin.status}: ${plugin.error}`
    : plugin.status;
  return `${plugin.name}@${formatVersion(plugin.version)} [${status}]`;
}

export async function handlePluginCommand(
  content: string | null,
  context: IChatCommandContext,
  loader?: PluginLoaderService
): Promise<void> {
  const tokens: string[] = (content ?? '')
    .trim()
    .split(/\s+/)
    .filter((token: string): boolean => token.length > 0);
  const action: string = tokens[0]?.toLowerCase() ?? '';
  const target: string = tokens.slice(1).join(' ').trim();

  try {
    const service: PluginLoaderService =
      loader ?? PluginLoaderService.getInstance();

    switch (action) {
      case 'reload': {
        const result: IPluginReloadResult = await service.reload();
        sendMessage(
          context,
          '#36',
          result.total,
          result.loaded,
          result.disabled,
          result.failed
        );
        break;
      }
      case 'list': {
        const plugins: IPluginRecord[] = service.list();
        if (plugins.length === 0) {
          sendMessage(context, '#37');
          break;
        }
        const description: string = plugins
          .map((plugin: IPluginRecord): string => formatPlugin(plugin))
          .join(', ');
        sendMessage(context, '#38', plugins.length, description);
        break;
      }
      case 'disabled':
      case 'disable': {
        if (target.length === 0) {
          sendMessage(context, '#35');
          break;
        }
        if (!service.has(target)) {
          sendMessage(context, '#41', target);
          break;
        }
        const record: IPluginRecord = await service.disable(target);
        sendMessage(context, '#39', record.name);
        break;
      }
      case 'enabled':
      case 'enable': {
        if (target.length === 0) {
          sendMessage(context, '#35');
          break;
        }
        if (!service.has(target)) {
          sendMessage(context, '#41', target);
          break;
        }
        const record: IPluginRecord = await service.enable(target);
        sendMessage(context, '#40', record.name);
        break;
      }
      default: {
        sendMessage(context, '#35');
      }
    }
  } catch (error: unknown) {
    sendMessage(context, '#42', getErrorMessage(error));
  }
}
