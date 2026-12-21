import { clearInterval, setInterval } from 'node:timers';
import { Command, OptionValues } from 'commander';
import open from 'open';
import Config from './config';
import PluginLoaderService from './service/pluginLoaderService';
import { getErrorMessage } from './service/plugin/pluginError';
import WebService from './service/webService';
import WebsocketService from './service/webSocketService';
import InitUtils from './utils/init';
import LogoUtils from './utils/logo';
import UpdateUtils from './utils/update';
import BaseUtils from './utils/base';
import AuthUtils from './utils/auth';
import { LOGGER } from './utils/logger';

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
        const [host, port] = [
          Config.get('global', 'host'),
          Config.get('global', 'port') + 1
        ];
        WebService.listen(
          {
            host,
            port
          },
          async (): Promise<void> => {
            const API_URL: string = `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}`;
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

LogoUtils(`${Config.APP_NAME}`, 50, 50).then(() => {
  LOGGER.info(Config.LANGUAGE.translate('#0'));
  LOGGER.info(Config.LANGUAGE.translate('#3'));

  UpdateUtils().finally((): void => {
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
  });
});

process.on('SIGINT', (): void => {
  LOGGER.flush();
  BaseUtils.exitWithMessage();
});
process.on('SIGTERM', (): void => {
  LOGGER.flush();
  BaseUtils.exitWithMessage();
});
process.on('beforeExit', (): void => LOGGER.flush());

export default App;
