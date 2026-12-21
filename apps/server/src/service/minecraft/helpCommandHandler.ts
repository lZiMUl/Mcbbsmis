import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';

export function handleHelpCommand(context: IChatCommandContext): void {
  context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#57')}`);
  context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#58')}`);
  context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#43')}`);
  context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#59')}`);
  context.sendMessage(`§9Helper §a${Config.LANGUAGE.translate('#35')}`);
}
