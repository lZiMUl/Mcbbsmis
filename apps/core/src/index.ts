import Config from './config';
import PluginLoaderService from './service/pluginLoaderService';
import ShutdownService from './service/shutdownService';
import WebsocketService from './service/webSocketService';
import { getErrorMessage } from './service/plugin/pluginError';
import App from './app';
import initUtils from './utils/init';
import LogoUtils from './utils/logo';
import updateUtils from './utils/update';
import { LOGGER } from './utils/logger';
import { formatMessage } from './utils/formatMessage';

function describeReason(reason: unknown): string {
  if (reason instanceof Error) {
    return reason.stack ?? reason.message;
  }
  if (typeof reason === 'string') {
    return reason;
  }
  try {
    return JSON.stringify(reason);
  } catch {
    return String(reason);
  }
}

function startShutdown(reason: string, exitCode: number): void {
  void ShutdownService.getInstance()
    .shutdown(reason, exitCode)
    .catch((error: unknown): void => {
      LOGGER.error(
        formatMessage(Config.LANGUAGE.translate('110'), [describeReason(error)])
      );
      process.exit(exitCode);
    });
}

function handleUnhandledRejection(reason: unknown): void {
  LOGGER.error(
    formatMessage(Config.LANGUAGE.translate('111'), [describeReason(reason)])
  );
}

function handleUncaughtException(
  error: Error,
  origin: NodeJS.UncaughtExceptionOrigin
): void {
  LOGGER.error(
    formatMessage(Config.LANGUAGE.translate('112'), [
      origin,
      error.stack ?? error.message
    ])
  );
  startShutdown('uncaughtException', 1);
}

function registerShutdownSteps(): void {
  const shutdown: ShutdownService = ShutdownService.getInstance();

  shutdown.register({
    name: 'websocket-server',
    run: async (): Promise<void> => {
      const websocket: WebsocketService | undefined =
        WebsocketService.getExisting();
      if (websocket !== void 0) {
        await websocket.stop();
      }
    }
  });

  shutdown.register({
    name: 'plugins',
    run: async (): Promise<void> => {
      await PluginLoaderService.getInstance().unloadAllPlugins();
    }
  });
}

function registerProcessHandlers(): void {
  process.on('SIGINT', (): void => {
    startShutdown('SIGINT', 0);
  });
  process.on('SIGTERM', (): void => {
    startShutdown('SIGTERM', 0);
  });
  process.on('beforeExit', (): void => {
    LOGGER.flush();
  });
  process.on('unhandledRejection', handleUnhandledRejection);
  process.on('uncaughtException', handleUncaughtException);
}

async function reloadPlugins(): Promise<void> {
  try {
    await PluginLoaderService.getInstance().reload();
  } catch (error: unknown) {
    const message: string = Config.LANGUAGE.translate('42').replace(
      '%s',
      getErrorMessage(error)
    );
    LOGGER.error(message);
  }
}

async function start(): Promise<void> {
  await LogoUtils(`${Config.APP_NAME}`, 50, 50);
  LOGGER.info(Config.LANGUAGE.translate('0'));
  LOGGER.info(Config.LANGUAGE.translate('3'));
  await updateUtils();
  LOGGER.info(Config.LANGUAGE.translate('8'));
  const started: boolean = await initUtils();
  if (!started) {
    return;
  }
  await reloadPlugins();
}

registerShutdownSteps();
registerProcessHandlers();

void start().catch(handleUnhandledRejection);

export default App;
