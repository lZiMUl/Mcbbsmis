import type BiliSender from 'bili-sender';

import Config from '../../config';
import type { IChatCommandContext } from '../../interfaces/IChatCommandContext';
import type { IInterceptedSend } from '../../interfaces/IInterceptedSend';
import PluginRuntimeService from '../pluginRuntimeService';

export function handleSendCommand(
  content: string | null,
  bili: BiliSender,
  context: IChatCommandContext
): void {
  if (content === null) {
    // A `$send` command with no content has nothing to send; skip it instead of
    // passing null through the interceptor chain and to bili.send.
    return;
  }
  const message: string = context.resourcePack
    ? content.replace(/[\uEF00-\uEF51]/g, (code: string): string =>
        Config.EMOJIS.getNameByCode(code)
      )
    : content;
  const intercepted: IInterceptedSend =
    PluginRuntimeService.getInstance().interceptSend({
      target: 'danmaku',
      content: message
    });
  if (!intercepted.cancelled) {
    bili?.send(intercepted.content);
  }
}
