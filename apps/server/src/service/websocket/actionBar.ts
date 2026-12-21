import { ELiveEvent } from '../../enums/ELiveEvent';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import type { ILiveEventMessages } from '../../interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../../interfaces/IListenEventOptions';
import { minecraftColor } from '../../utils/minecraftColor';
import type TickerService from '../tickerService';

export function buildActionBar(
  tickerService: TickerService<string | number | null>,
  messages: ILiveEventMessages,
  status: IListenEventOptions
): Array<string> {
  const ActionBar: Array<string> = [];
  const joinUser: string | null = tickerService.getData<string>(
    ELiveEvent.USER_JOIN
  );

  if (status.join && joinUser) {
    ActionBar.push(
      `${minecraftColor(EMinecraftColor.WHITE)}${messages.join.replace(
        '%s',
        `${minecraftColor(EMinecraftColor.AQUA)}[${minecraftColor(
          EMinecraftColor.RED
        )}${joinUser}${minecraftColor(EMinecraftColor.AQUA)}]${minecraftColor(
          EMinecraftColor.WHITE
        )}`
      )}`
    );
  }

  if (status.view) {
    ActionBar.push(
      `${minecraftColor(EMinecraftColor.WHITE)}${messages.view}${minecraftColor(
        EMinecraftColor.LIGHT_PURPLE
      )}: ${minecraftColor(EMinecraftColor.AQUA)}[${minecraftColor(
        EMinecraftColor.WHITE
      )}${
        tickerService.getData<number>(ELiveEvent.VIEW_COUNT) || messages.loading
      }${minecraftColor(EMinecraftColor.AQUA)}]`
    );
  }
  if (status.online) {
    ActionBar.push(
      `${minecraftColor(EMinecraftColor.WHITE)}${messages.online}${minecraftColor(
        EMinecraftColor.LIGHT_PURPLE
      )}: ${minecraftColor(EMinecraftColor.AQUA)}[${minecraftColor(
        EMinecraftColor.WHITE
      )}${
        tickerService.getData<number>(ELiveEvent.ONLINE_COUNT) ||
        messages.loading
      }${minecraftColor(EMinecraftColor.AQUA)}]`
    );
  }

  return ActionBar;
}
