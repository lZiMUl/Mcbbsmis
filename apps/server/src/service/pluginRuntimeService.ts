import type BiliSender from 'bili-sender';

import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../interfaces/IInterceptedSend';
import type { IListenInterceptEvent } from '../interfaces/IListenInterceptEvent';
import type { IListenInterceptResult } from '../interfaces/IListenInterceptResult';
import type { IPluginDanmaku } from '../interfaces/IPluginDanmaku';
import type { IPluginInterceptorRegistry } from '../interfaces/IPluginInterceptorRegistry';
import type { IRegisteredDanmakuListener } from '../interfaces/IRegisteredDanmakuListener';
import type { IRegisteredListenInterceptor } from '../interfaces/IRegisteredListenInterceptor';
import type { IRegisteredSendInterceptor } from '../interfaces/IRegisteredSendInterceptor';
import type { ISendDanmaku } from '../interfaces/ISendDanmaku';
import type { ISendInterceptEvent } from '../interfaces/ISendInterceptEvent';
import type { ISendInterceptResult } from '../interfaces/ISendInterceptResult';
import type { TDanmakuListener } from '../types/TDanmakuListener';
import type { TListenInterceptor } from '../types/TListenInterceptor';
import type { TSendInterceptor } from '../types/TSendInterceptor';
import { LOGGER } from '../utils/logger';
import { getErrorMessage } from './plugin/pluginError';

class PluginRuntimeService {
  private static INSTANCE: PluginRuntimeService | undefined;

  private readonly sendInterceptors: IRegisteredSendInterceptor[] = [];
  private readonly listenInterceptors: IRegisteredListenInterceptor[] = [];
  private readonly danmakuListeners: IRegisteredDanmakuListener[] = [];
  private biliSender: BiliSender | undefined;

  public static getInstance(): PluginRuntimeService {
    const existing: PluginRuntimeService | undefined =
      PluginRuntimeService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: PluginRuntimeService = new PluginRuntimeService();
    PluginRuntimeService.INSTANCE = created;
    return created;
  }

  public attachBiliSender(sender: BiliSender | undefined): void {
    this.biliSender = sender;
  }

  public createInterceptorRegistry(owner: string): IPluginInterceptorRegistry {
    const normalizedOwner: string = owner.trim();
    return {
      send: (handler: TSendInterceptor): (() => void) =>
        this.addSendInterceptor(normalizedOwner, handler),
      listen: (handler: TListenInterceptor): (() => void) =>
        this.addListenInterceptor(normalizedOwner, handler)
    };
  }

  public createDanmakuApi(owner: string): IPluginDanmaku {
    const normalizedOwner: string = owner.trim();
    return {
      send: (message: string): Promise<boolean> => this.sendDanmaku(message),
      on: (listener: TDanmakuListener): (() => void) =>
        this.addDanmakuListener(normalizedOwner, listener)
    };
  }

  public interceptSend(event: ISendInterceptEvent): IInterceptedSend {
    let content: string = event.content;
    for (const entry of [...this.sendInterceptors]) {
      let result: ISendInterceptResult | void;
      try {
        result = entry.handler({ target: event.target, content });
      } catch (error: unknown) {
        LOGGER.warn(
          `[plugin] Send interceptor failed for ${entry.owner}: ${getErrorMessage(error)}`
        );
        continue;
      }
      if (result === void 0) {
        continue;
      }
      if (result.cancel === true) {
        return { cancelled: true, content };
      }
      if (typeof result.content === 'string') {
        content = result.content;
      }
    }
    return { cancelled: false, content };
  }

  public interceptListen(event: IListenInterceptEvent): IInterceptedListen {
    let data: unknown = event.data;
    for (const entry of [...this.listenInterceptors]) {
      let result: IListenInterceptResult | void;
      try {
        result = entry.handler({
          source: event.source,
          event: event.event,
          data
        });
      } catch (error: unknown) {
        LOGGER.warn(
          `[plugin] Listen interceptor failed for ${entry.owner}: ${getErrorMessage(error)}`
        );
        continue;
      }
      if (result === void 0) {
        continue;
      }
      if (result.cancel === true) {
        return { cancelled: true, data };
      }
      if (result.data !== void 0) {
        data = result.data;
      }
    }
    return { cancelled: false, data };
  }

  public async sendDanmaku(message: string): Promise<boolean> {
    const intercepted: IInterceptedSend = this.interceptSend({
      target: 'danmaku',
      content: message
    });
    if (intercepted.cancelled) {
      return false;
    }
    if (this.biliSender === void 0) {
      throw new Error('Bilibili sender is not available.');
    }
    return this.biliSender.send(intercepted.content);
  }

  public notifyDanmaku(danmaku: ISendDanmaku): void {
    for (const entry of [...this.danmakuListeners]) {
      try {
        entry.listener(danmaku);
      } catch (error: unknown) {
        LOGGER.warn(
          `[plugin] Danmaku listener failed for ${entry.owner}: ${getErrorMessage(error)}`
        );
      }
    }
  }

  public unregisterOwner(owner: string): void {
    const normalizedOwner: string = owner.trim();
    this.removeOwnerEntries(this.sendInterceptors, normalizedOwner);
    this.removeOwnerEntries(this.listenInterceptors, normalizedOwner);
    this.removeOwnerEntries(this.danmakuListeners, normalizedOwner);
  }

  public clear(): void {
    this.sendInterceptors.length = 0;
    this.listenInterceptors.length = 0;
    this.danmakuListeners.length = 0;
    this.biliSender = void 0;
  }

  private addSendInterceptor(
    owner: string,
    handler: TSendInterceptor
  ): () => void {
    const entry: IRegisteredSendInterceptor = { owner, handler };
    this.sendInterceptors.push(entry);
    return (): void => {
      this.removeEntry(this.sendInterceptors, entry);
    };
  }

  private addListenInterceptor(
    owner: string,
    handler: TListenInterceptor
  ): () => void {
    const entry: IRegisteredListenInterceptor = { owner, handler };
    this.listenInterceptors.push(entry);
    return (): void => {
      this.removeEntry(this.listenInterceptors, entry);
    };
  }

  private addDanmakuListener(
    owner: string,
    listener: TDanmakuListener
  ): () => void {
    const entry: IRegisteredDanmakuListener = { owner, listener };
    this.danmakuListeners.push(entry);
    return (): void => {
      this.removeEntry(this.danmakuListeners, entry);
    };
  }

  private removeEntry<T>(entries: T[], entry: T): void {
    const index: number = entries.indexOf(entry);
    if (index !== -1) {
      entries.splice(index, 1);
    }
  }

  private removeOwnerEntries<T extends { owner: string }>(
    entries: T[],
    owner: string
  ): void {
    for (let index: number = entries.length - 1; index >= 0; index -= 1) {
      if (entries[index].owner === owner) {
        entries.splice(index, 1);
      }
    }
  }
}

export default PluginRuntimeService;
