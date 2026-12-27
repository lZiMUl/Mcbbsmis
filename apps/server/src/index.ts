import Config from './config';
import PluginLoaderService from './service/pluginLoaderService';
import ShutdownService from './service/shutdownService';
import WebsocketService from './service/webSocketService';
import { getErrorMessage } from './service/plugin/pluginError';
import App from './app';
import InitUtils from './utils/init';
import LogoUtils from './utils/logo';
import UpdateUtils from './utils/update';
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
        formatMessage(Config.LANGUAGE.translate('#110'), [
          describeReason(error)
        ])
      );
      process.exit(exitCode);
    });
}

function handleUnhandledRejection(reason: unknown): void {
  LOGGER.error(
    formatMessage(Config.LANGUAGE.translate('#111'), [describeReason(reason)])
  );
}

function handleUncaughtException(
  error: Error,
  origin: NodeJS.UncaughtExceptionOrigin
): void {
  LOGGER.error(
    formatMessage(Config.LANGUAGE.translate('#112'), [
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

registerShutdownSteps();
registerProcessHandlers();

LogoUtils(`${Config.APP_NAME}`, 50, 50).then(() => {
  LOGGER.info(Config.LANGUAGE.translate('#0'));
  LOGGER.info(Config.LANGUAGE.translate('#3'));

  LOGGER.info(Config.LANGUAGE.translate('#8'));
  InitUtils();
  void PluginLoaderService.getInstance()
    .reload()
    .catch((error: unknown): void => {
      const message: string = Config.LANGUAGE.translate('#42').replace(
        '%s',
        getErrorMessage(error)
      );
      LOGGER.error(message);
    });
  // Update check runs in the background so a slow update server never blocks startup.
  // UpdateUtils catches all errors internally and logs them via LOGGER.
  void UpdateUtils();
});

export default App;
