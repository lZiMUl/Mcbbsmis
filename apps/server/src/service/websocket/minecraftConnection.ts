import type { RawData, WebSocket } from 'ws';
import type BiliSender from 'bili-sender';

import Config from '../../config';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import { LOGGER } from '../../utils/logger';
import { minecraftTemplate } from '../../utils/minecraftColor';
import MinecraftService from '../minecraftService';

export function attachMinecraftConnection(
  socket: InstanceType<typeof WebSocket>,
  bili: BiliSender,
  getMinecraft: () => MinecraftService | undefined,
  setMinecraft: (minecraft: MinecraftService) => void
): void {
  LOGGER.info(Config.LANGUAGE.translate('#19'));
  LOGGER.info(Config.LANGUAGE.translate('#22'));
  const minecraft: MinecraftService = new MinecraftService(socket);
  setMinecraft(minecraft);
  minecraft.sendMessage(
    minecraftTemplate(
      `%cStatus %c${Config.LANGUAGE.translate('#22')}`,
      EMinecraftColor.BLUE,
      EMinecraftColor.GREEN
    )
  );
  socket.addListener('message', (rawData: RawData): void => {
    try {
      getMinecraft()?.parseEventResult(rawData.toString(), bili);
    } catch (error: unknown) {
      LOGGER.warn({ err: error }, 'Failed to handle inbound Minecraft message');
    }
  });
  socket.addListener('error', (error: unknown): void => {
    LOGGER.error({ err: error }, 'Minecraft socket error');
  });
}
