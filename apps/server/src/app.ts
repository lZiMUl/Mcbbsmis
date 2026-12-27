import { clearInterval, setInterval } from 'node:timers';
import { Command, OptionValues } from 'commander';
import open from 'open';
import Config from './config';
import WebService from './service/webService';
import WebsocketService from './service/webSocketService';
import AuthUtils from './utils/auth';
import { LOGGER } from './utils/logger';

function isLoopbackHost(host: string): boolean {
  return host === '127.0.0.1' || host === '::1' || host === 'localhost';
}

function resolveWebHost(): string {
  const configured: string | undefined =
    process.env.MCBBSMIS_WEB_HOST ?? Config.get('global', 'host');
  if (!configured) {
    return '127.0.0.1';
  }
  if (!isLoopbackHost(configured)) {
    LOGGER.warn(
      `Config panel host '${configured}' is not a loopback address; using 127.0.0.1.`
    );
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

  const checkLogin: NodeJS.Timeout = setInterval((): void => {
    if (auth.has(uuid)) {
      clearInterval(checkLogin);
      LOGGER.info(Config.LANGUAGE.translate('#15'));

      if (options.configurePanel) {
        const host: string = resolveWebHost();
        const port: number = Config.get('global', 'port') + 1;
        WebService.listen(
          {
            host,
            port
          },
          async (): Promise<void> => {
            const API_URL: string = `http://${host === '::1' ? '[::1]' : host}:${port}`;
            const CLIENT_URL: string =
              process.env.MCBBSMIS_CLIENT_URL ?? 'http://127.0.0.1:3000';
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
      } else {
        WebsocketService.create();
      }
    }
  }, 2000);
}

export default App;
