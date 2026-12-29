import type { Server } from 'node:http';
import { clearInterval, setInterval } from 'node:timers';
import { Command, OptionValues } from 'commander';
import open from 'open';
import Config from './config';
import ShutdownService from './service/shutdownService';
import WebService from './service/webService';
import WebsocketService from './service/webSocketService';
import AuthUtils from './utils/auth';
import { formatMessage } from './utils/formatMessage';
import { LOGGER } from './utils/logger';

function closeHttpServer(server: Server): Promise<void> {
  return new Promise<void>((resolve: () => void): void => {
    try {
      server.close((error?: Error): void => {
        if (error !== void 0) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('107'), [error.message])
          );
        }
        resolve();
      });
      if (typeof server.closeIdleConnections === 'function') {
        server.closeIdleConnections();
      }
    } catch (error: unknown) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('107'), [
          error instanceof Error ? error.message : String(error)
        ])
      );
      resolve();
    }
  });
}

function isLoopbackHost(host: string): boolean {
  return host === '127.0.0.1' || host === '::1' || host === 'localhost';
}

function getConfiguredHost(): string | undefined {
  return process.env.MCBBSMIS_WEB_HOST ?? Config.get('global', 'host');
}

function formatUrlHost(host: string): string {
  return host.includes(':') ? `[${host}]` : host;
}

function resolvePanelHost(host: string | undefined): string {
  const trimmed: string = (host ?? '').trim();
  if (
    !trimmed ||
    trimmed === '0.0.0.0' ||
    trimmed === '::' ||
    isLoopbackHost(trimmed)
  ) {
    return '127.0.0.1';
  }
  return trimmed;
}

function resolveWebHost(): string {
  const configured: string | undefined = getConfiguredHost();
  if (!configured) {
    return '127.0.0.1';
  }
  if (!isLoopbackHost(configured)) {
    LOGGER.warn(formatMessage(Config.LANGUAGE.translate('108'), [configured]));
    return '127.0.0.1';
  }
  return configured;
}

function App(uuid: string): void {
  const program: Command = new Command(Config.APP_NAME);

  program.version(Config.APP_VERSION);

  program.option('-c, --configure-panel', 'Open Web Configure Panel', false);

  program.parse(process.argv);

  const options: OptionValues = program.opts();

  const auth: AuthUtils = AuthUtils.create(uuid);
  const shutdown: ShutdownService = ShutdownService.getInstance();

  const checkLogin: NodeJS.Timeout = setInterval((): void => {
    if (auth.has(uuid)) {
      clearInterval(checkLogin);
      LOGGER.info(Config.LANGUAGE.translate('15'));

      if (options.configurePanel) {
        const configuredHost: string | undefined = getConfiguredHost();
        const host: string = resolveWebHost();
        const port: number = Config.get('global', 'port') + 1;
        const server: Server = WebService.listen(
          {
            host,
            port
          },
          async (): Promise<void> => {
            const API_URL: string = `http://${formatUrlHost(host)}:${port}`;
            const CLIENT_URL: string =
              process.env.MCBBSMIS_PANEL_URL ??
              `http://${formatUrlHost(resolvePanelHost(configuredHost))}:3000`;
            try {
              await open(CLIENT_URL);
            } catch (error) {
              if (error instanceof Error) {
                LOGGER.info(CLIENT_URL);
                LOGGER.info(API_URL);
              }
            }
          }
        );
        shutdown.register({
          name: 'config-panel-server',
          run: (): Promise<void> => closeHttpServer(server)
        });
      } else {
        WebsocketService.create();
      }
    }
  }, 2000);

  shutdown.register({
    name: 'login-watcher',
    run: (): void => {
      clearInterval(checkLogin);
    }
  });
}

export default App;
