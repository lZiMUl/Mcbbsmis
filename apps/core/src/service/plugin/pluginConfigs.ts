import Config from '../../config';
import type { IGlobalConfig } from '../../interfaces/IGlobalConfig';
import type { IPluginConfig } from '../../interfaces/IPluginConfig';
import type BlacklistService from '../blacklistService';

function getConfigValue<
  T extends keyof IGlobalConfig,
  V extends keyof IGlobalConfig[T]
>(root: T, key: V): IGlobalConfig[T][V] {
  return Config.get(root, key);
}

export function createPluginConfigsApi(
  blacklistService: BlacklistService
): IPluginConfig {
  return {
    get: getConfigValue,
    danmaku: {
      list: (): string[] => blacklistService.listDanmaku(),
      add: (content: string): boolean => blacklistService.addDanmaku(content),
      remove: (content: string): boolean =>
        blacklistService.removeDanmaku(content),
      isBlocked: (content: string): boolean =>
        blacklistService.isDanmakuBlocked(content)
    },
    user: {
      list: (): string[] => blacklistService.listUsers(),
      add: (name: string): boolean => blacklistService.addUser(name),
      remove: (name: string): boolean => blacklistService.removeUser(name),
      isBlocked: (name: string): boolean => blacklistService.isUserBlocked(name)
    }
  };
}
