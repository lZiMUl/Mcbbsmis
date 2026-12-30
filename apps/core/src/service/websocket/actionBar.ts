import { ELiveEvent } from '../../enums/ELiveEvent';
import { EMinecraftColor } from '../../enums/EMinecraftColor';
import type { ILiveEventMessages } from '../../interfaces/ILiveEventMessages';
import type { IListenEventOptions } from '../../interfaces/IListenEventOptions';
import { minecraftTemplate } from '../../utils/minecraftColor';
import type TickerService from '../tickerService';

export function buildActionBar(
  tickerService: TickerService<string | number | null>,
  messages: ILiveEventMessages,
  status: IListenEventOptions
): Array<string> {
  const actionBar: Array<string> = [];
  const joinUser: string | null = tickerService.getData<string>(
    ELiveEvent.USER_JOIN
  );

  if (status.join) {
    const joinOverride: string | null = tickerService.getOverride(
      ELiveEvent.USER_JOIN
    );
    if (joinOverride !== null) {
      actionBar.push(joinOverride);
    } else if (joinUser) {
      actionBar.push(
        minecraftTemplate(
          `%c${messages.join.replace('%s', `%c[%c${joinUser}%c]%c`)}`,
          EMinecraftColor.WHITE,
          EMinecraftColor.AQUA,
          EMinecraftColor.RED,
          EMinecraftColor.AQUA,
          EMinecraftColor.WHITE
        )
      );
    }
  }

  if (status.view) {
    const viewOverride: string | null = tickerService.getOverride(
      ELiveEvent.VIEW_COUNT
    );
    if (viewOverride !== null) {
      actionBar.push(viewOverride);
    } else {
      actionBar.push(
        minecraftTemplate(
          `%c${messages.view}%c: %c[%c${
            tickerService.getData<number>(ELiveEvent.VIEW_COUNT) ||
            messages.loading
          }%c]`,
          EMinecraftColor.WHITE,
          EMinecraftColor.LIGHT_PURPLE,
          EMinecraftColor.AQUA,
          EMinecraftColor.WHITE,
          EMinecraftColor.AQUA
        )
      );
    }
  }
  if (status.online) {
    const onlineOverride: string | null = tickerService.getOverride(
      ELiveEvent.ONLINE_COUNT
    );
    if (onlineOverride !== null) {
      actionBar.push(onlineOverride);
    } else {
      actionBar.push(
        minecraftTemplate(
          `%c${messages.online}%c: %c[%c${
            tickerService.getData<number>(ELiveEvent.ONLINE_COUNT) ||
            messages.loading
          }%c]`,
          EMinecraftColor.WHITE,
          EMinecraftColor.LIGHT_PURPLE,
          EMinecraftColor.AQUA,
          EMinecraftColor.WHITE,
          EMinecraftColor.AQUA
        )
      );
    }
  }

  return actionBar;
}
