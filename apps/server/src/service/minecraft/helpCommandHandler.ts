import Config from '../../config';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import { EMinecraftFormat } from '../../enums/EMinecraftFormat';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import { minecraftTemplate } from '../../utils/minecraftColor';
import PluginCommandService from '../pluginCommandService';

export function handleHelpCommand(
  context: IChatCommandContext,
  commandService: PluginCommandService = PluginCommandService.getInstance()
): void {
  const prefix: string = minecraftTemplate(
    '%cHelper %c',
    EMinecraftColor.BLUE,
    EMinecraftColor.GREEN
  );
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#57')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#58')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#43')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#59')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#35')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#76')}`);
  for (const command of commandService.list()) {
    context.sendMessage(
      `${EMinecraftFormat.RESET}${prefix}$${command.name} - (${command.plugin}@${command.version.join('.')}) [${command.description}]`
    );
  }
}
