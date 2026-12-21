import Config from '../../config';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import { minecraftColor } from '../../utils/minecraftColor';

export function handleHelpCommand(context: IChatCommandContext): void {
  const prefix: string = `${minecraftColor(
    EMinecraftColor.BLUE
  )}Helper ${minecraftColor(EMinecraftColor.GREEN)}`;
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#57')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#58')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#43')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#59')}`);
  context.sendMessage(`${prefix}${Config.LANGUAGE.translate('#35')}`);
}
