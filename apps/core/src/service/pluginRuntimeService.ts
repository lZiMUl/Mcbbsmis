import type BiliSender from 'bili-sender';

import Config from '../config';
import type { IInterceptedListen } from '../interfaces/IInterceptedListen';
import type { IInterceptedSend } from '../interfaces/IInterceptedSend';
import type { IInterceptorOptions } from '../interfaces/IInterceptorOptions';
import type { IListenInterceptEvent } from '../interfaces/IListenInterceptEvent';
import type { IListenInterceptResult } from '../interfaces/IListenInterceptResult';
import type { IMinecraftSender } from '../interfaces/IMinecraftSender';
import type { IOwned } from '../interfaces/IOwned';
import type { IPluginChat } from '../interfaces/IPluginChat';
import type { IPluginDanmaku } from '../interfaces/IPluginDanmaku';
import type { IPluginInterceptorRegistry } from '../interfaces/IPluginInterceptorRegistry';
import type { IPrioritized } from '../interfaces/IPrioritized';
import type { IRegisteredDanmakuListener } from '../interfaces/IRegisteredDanmakuListener';
import type { IRegisteredListenInterceptor } from '../interfaces/IRegisteredListenInterceptor';
import type { IRegisteredSendInterceptor } from '../interfaces/IRegisteredSendInterceptor';
import type { ISendDanmaku } from '../interfaces/ISendDanmaku';
import type { ISendInterceptEvent } from '../interfaces/ISendInterceptEvent';
import type { ISendInterceptResult } from '../interfaces/ISendInterceptResult';
import type { IThenable } from '../interfaces/IThenable';
import type { TDanmakuListener } from '../types/TDanmakuListener';
import type { TListenInterceptor } from '../types/TListenInterceptor';
import type { TSendInterceptor } from '../types/TSendInterceptor';
import { formatMessage } from '../utils/formatMessage';
import { LOGGER } from '../utils/logger';
import { getErrorMessage } from './plugin/pluginError';

const DANMAKU_RATE_LIMIT_MAX_SENDS: number = 5;
const DANMAKU_RATE_LIMIT_WINDOW_MS: number = 10_000;

function isThenable(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof (value as IThenable).then === 'function';
}

function normalizePriority(options: IInterceptorOptions | undefined): number {
  const priority: number | undefined = options?.priority;
  if (typeof priority !== 'number' || !Number.isFinite(priority)) {
    return 0;
  }
  return priority;
}

class PluginRuntimeService {
  private static INSTANCE: PluginRuntimeService | undefined;

  private readonly sendInterceptors: IRegisteredSendInterceptor[] = [];
  private readonly listenInterceptors: IRegisteredListenInterceptor[] = [];
  private readonly danmakuListeners: IRegisteredDanmakuListener[] = [];
  private readonly activeOwners: Set<string> = new Set<string>();
  private readonly danmakuSendTimestamps: Map<string, number[]> = new Map<
    string,
    number[]
  >();
  private isInterceptingDanmakuSend: boolean = false;
  private biliSender: BiliSender | undefined;
  private minecraftSender: IMinecraftSender | undefined;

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

  public attachMinecraftSender(sender: IMinecraftSender | undefined): void {
    this.minecraftSender = sender;
  }

  public registerOwner(owner: string): void {
    const normalizedOwner: string = owner.trim();
    if (normalizedOwner.length === 0) {
      return;
    }
    this.activeOwners.add(normalizedOwner);
  }

  public createInterceptorRegistry(owner: string): IPluginInterceptorRegistry {
    const normalizedOwner: string = owner.trim();
    this.registerOwner(normalizedOwner);
    return {
      send: (
        handler: TSendInterceptor,
        options?: IInterceptorOptions
      ): (() => void) =>
        this.addSendInterceptor(normalizedOwner, handler, options),
      listen: (
        handler: TListenInterceptor,
        options?: IInterceptorOptions
      ): (() => void) =>
        this.addListenInterceptor(normalizedOwner, handler, options)
    };
  }

  public createDanmakuApi(owner: string): IPluginDanmaku {
    const normalizedOwner: string = owner.trim();
    this.registerOwner(normalizedOwner);
    return {
      send: (message: string): Promise<boolean> =>
        this.sendDanmaku(message, normalizedOwner),
      on: (listener: TDanmakuListener): (() => void) =>
        this.addDanmakuListener(normalizedOwner, listener)
    };
  }

  public createChatApi(owner: string): IPluginChat {
    const normalizedOwner: string = owner.trim();
    this.registerOwner(normalizedOwner);
    return {
      send: (message: string): Promise<boolean> =>
        this.sendMinecraftMessage(message, normalizedOwner)
    };
  }

  public interceptSend(event: ISendInterceptEvent): IInterceptedSend {
    const isDanmaku: boolean = event.target === 'danmaku';
    if (isDanmaku && this.isInterceptingDanmakuSend) {
      LOGGER.warn(Config.LANGUAGE.translate('133'));
      return { cancelled: true, content: event.content };
    }
    if (isDanmaku) {
      this.isInterceptingDanmakuSend = true;
    }
    try {
      let content: string = event.content;
      for (const entry of this.getOrderedEntries(this.sendInterceptors)) {
        let result: ISendInterceptResult | void;
        try {
          result = entry.handler({ target: event.target, content });
        } catch (error: unknown) {
          LOGGER.warn(
            formatMessage(Config.LANGUAGE.translate('134'), [
              entry.owner,
              getErrorMessage(error)
            ])
          );
          continue;
        }
        if (isThenable(result)) {
          this.warnAndDiscardAsyncResult(
            result,
            'Send interceptor',
            entry.owner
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
    } finally {
      if (isDanmaku) {
        this.isInterceptingDanmakuSend = false;
      }
    }
  }

  public interceptListen(event: IListenInterceptEvent): IInterceptedListen {
    const originalData: unknown = event.data;
    let data: unknown = originalData;
    let suppressed: boolean = false;
    let override: string | undefined = void 0;
    for (const entry of this.getOrderedEntries(this.listenInterceptors)) {
      let result: IListenInterceptResult | void;
      try {
        result = entry.handler({
          source: event.source,
          event: event.event,
          data: originalData
        });
      } catch (error: unknown) {
        LOGGER.warn(
          formatMessage(Config.LANGUAGE.translate('135'), [
            entry.owner,
            getErrorMessage(error)
          ])
        );
        continue;
      }
      if (isThenable(result)) {
        this.warnAndDiscardAsyncResult(
          result,
          'Listen interceptor',
          entry.owner
        );
        continue;
      }
      if (result === void 0) {
        continue;
      }
      if (result.cancel === true) {
        suppressed = true;
        override =
          typeof result.data === 'string' && result.data.length > 0
            ? result.data
            : void 0;
      } else if (result.data !== void 0) {
        data = result.data;
      }
    }
    return override === void 0
      ? { suppressed, data }
      : { suppressed, data, override };
  }

  public async sendDanmaku(message: string, owner: string): Promise<boolean> {
    const normalizedOwner: string = owner.trim();
    if (!this.activeOwners.has(normalizedOwner)) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('136'), [
          normalizedOwner.length > 0 ? normalizedOwner : '<empty>'
        ])
      );
      return false;
    }
    if (this.isInterceptingDanmakuSend) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('137'), [normalizedOwner])
      );
      return false;
    }
    if (this.isDanmakuRateLimited(normalizedOwner)) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('138'), [normalizedOwner])
      );
      return false;
    }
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
    this.recordDanmakuSend(normalizedOwner);
    return this.biliSender.send(intercepted.content);
  }

  public async sendMinecraftMessage(
    message: string,
    owner: string
  ): Promise<boolean> {
    const normalizedOwner: string = owner.trim();
    if (!this.activeOwners.has(normalizedOwner)) {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('169'), [
          normalizedOwner.length > 0 ? normalizedOwner : '<empty>'
        ])
      );
      return false;
    }
    if (this.minecraftSender === void 0) {
      return false;
    }
    const prefixedMessage: string = `§9Plugin §c${normalizedOwner}§d: §b${message}`;
    return this.minecraftSender.sendPluginMessage(prefixedMessage);
  }

  public notifyDanmaku(danmaku: ISendDanmaku): void {
    for (const entry of [...this.danmakuListeners]) {
      try {
        const result: unknown = entry.listener(danmaku);
        if (isThenable(result)) {
          this.warnAndDiscardAsyncResult(
            result,
            'Danmaku listener',
            entry.owner
          );
        }
      } catch (error: unknown) {
        LOGGER.warn(
          formatMessage(Config.LANGUAGE.translate('139'), [
            entry.owner,
            getErrorMessage(error)
          ])
        );
      }
    }
  }

  public unregisterOwner(owner: string): void {
    const normalizedOwner: string = owner.trim();
    this.activeOwners.delete(normalizedOwner);
    this.danmakuSendTimestamps.delete(normalizedOwner);
    this.removeOwnerEntries(this.sendInterceptors, normalizedOwner);
    this.removeOwnerEntries(this.listenInterceptors, normalizedOwner);
    this.removeOwnerEntries(this.danmakuListeners, normalizedOwner);
  }

  public clear(): void {
    this.sendInterceptors.length = 0;
    this.listenInterceptors.length = 0;
    this.danmakuListeners.length = 0;
    this.activeOwners.clear();
    this.danmakuSendTimestamps.clear();
    this.isInterceptingDanmakuSend = false;
    this.biliSender = void 0;
    this.minecraftSender = void 0;
  }

  private addSendInterceptor(
    owner: string,
    handler: TSendInterceptor,
    options?: IInterceptorOptions
  ): () => void {
    const entry: IRegisteredSendInterceptor = {
      owner,
      handler,
      priority: normalizePriority(options)
    };
    this.sendInterceptors.push(entry);
    return (): void => {
      this.removeEntry(this.sendInterceptors, entry);
    };
  }

  private addListenInterceptor(
    owner: string,
    handler: TListenInterceptor,
    options?: IInterceptorOptions
  ): () => void {
    const entry: IRegisteredListenInterceptor = {
      owner,
      handler,
      priority: normalizePriority(options)
    };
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

  private getOrderedEntries<T extends IPrioritized>(entries: T[]): T[] {
    // Array.prototype.sort is stable, so equal priorities keep registration order.
    return [...entries].sort(
      (left: T, right: T): number => right.priority - left.priority
    );
  }

  private warnAndDiscardAsyncResult(
    result: unknown,
    kind: string,
    owner: string
  ): void {
    LOGGER.warn(formatMessage(Config.LANGUAGE.translate('140'), [kind, owner]));
    void Promise.resolve(result).catch((error: unknown): void => {
      LOGGER.warn(
        formatMessage(Config.LANGUAGE.translate('141'), [
          kind,
          owner,
          getErrorMessage(error)
        ])
      );
    });
  }

  private isDanmakuRateLimited(owner: string): boolean {
    const timestamps: number[] | undefined =
      this.danmakuSendTimestamps.get(owner);
    if (timestamps === void 0) {
      return false;
    }
    const cutoff: number = Date.now() - DANMAKU_RATE_LIMIT_WINDOW_MS;
    const recent: number[] = timestamps.filter(
      (timestamp: number): boolean => timestamp > cutoff
    );
    if (recent.length === 0) {
      this.danmakuSendTimestamps.delete(owner);
    } else {
      this.danmakuSendTimestamps.set(owner, recent);
    }
    return recent.length >= DANMAKU_RATE_LIMIT_MAX_SENDS;
  }

  private recordDanmakuSend(owner: string): void {
    const timestamps: number[] = this.danmakuSendTimestamps.get(owner) ?? [];
    timestamps.push(Date.now());
    this.danmakuSendTimestamps.set(owner, timestamps);
  }

  private removeEntry<T>(entries: T[], entry: T): void {
    const index: number = entries.indexOf(entry);
    if (index !== -1) {
      entries.splice(index, 1);
    }
  }

  private removeOwnerEntries<T extends IOwned>(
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
