import Config from './config';
import PluginLoaderService from './service/pluginLoaderService';
import { getErrorMessage } from './service/plugin/pluginError';
import App from './app';
import InitUtils from './utils/init';
import LogoUtils from './utils/logo';
import UpdateUtils from './utils/update';
import BaseUtils from './utils/base';
import { LOGGER } from './utils/logger';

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
