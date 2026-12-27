import Config from '../../config';
import type { IPluginContext } from '../../interfaces/IPluginContext';
import type { TPluginHook } from '../../types/TPluginHook';
import { formatMessage } from '../../utils/formatMessage';
import { LOGGER } from '../../utils/logger';

export const PLUGIN_HOOK_TIMEOUT_MS: number = 10_000;

export async function invokeHookWithTimeout(
  hook: TPluginHook,
  context: IPluginContext,
  pluginName: string,
  hookName: string
): Promise<void> {
  const hookPromise: Promise<void> = Promise.resolve(hook(context));
  hookPromise.catch((): void => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise: Promise<void> = new Promise<void>(
    (_resolve: () => void, reject: (reason: unknown) => void): void => {
      timer = setTimeout((): void => {
        const message: string = formatMessage(
          Config.LANGUAGE.translate('#142'),
          [hookName, pluginName, PLUGIN_HOOK_TIMEOUT_MS]
        );
        LOGGER.error(message);
        reject(new Error(message));
      }, PLUGIN_HOOK_TIMEOUT_MS);
    }
  );
  try {
    await Promise.race([hookPromise, timeoutPromise]);
  } finally {
    if (timer !== void 0) {
      clearTimeout(timer);
    }
  }
}
