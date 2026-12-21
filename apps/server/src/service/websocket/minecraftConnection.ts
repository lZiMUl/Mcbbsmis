import type { RawData, WebSocket } from 'ws';
import type BiliSender from 'bili-sender';

import Config from '../../config';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import { LOGGER } from '../../utils/logger';
import { minecraftColor } from '../../utils/minecraftColor';
import MinecraftService from '../minecraftService';

export function attachMinecraftConnection(
  socket: InstanceType<typeof WebSocket>,
  bili: BiliSender,
  getMinecraft: () => MinecraftService | undefined,
  setMinecraft: (minecraft: MinecraftService) => void
): void {
  LOGGER.info(Config.LANGUAGE.translate('#22'));
  const minecraft: MinecraftService = new MinecraftService(socket);
  setMinecraft(minecraft);
  minecraft.sendMessage(
    `${minecraftColor(EMinecraftColor.BLUE)}Status ${minecraftColor(
      EMinecraftColor.GREEN
    )}${Config.LANGUAGE.translate('#22')}`
  );
  socket.addListener('message', (rawData: RawData): void => {
    getMinecraft()?.parseEventResult(rawData.toString(), bili);
  });
}
