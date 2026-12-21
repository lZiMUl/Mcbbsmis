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
  const ActionBar: Array<string> = [];
  const joinUser: string | null = tickerService.getData<string>(
    ELiveEvent.USER_JOIN
  );

  if (status.join && joinUser) {
    ActionBar.push(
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

  if (status.view) {
    ActionBar.push(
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
  if (status.online) {
    ActionBar.push(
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

  return ActionBar;
}
