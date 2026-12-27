import { describe, expect, it } from 'vitest';

import { ELanguage, Plugin } from '../src/index';
import type {
  IListenInterceptEvent,
  IPlugin,
  IPluginInterceptorRegistry,
  ISendInterceptEvent
} from '../src/index';

class TestPlugin extends Plugin implements IPlugin {
  public onLoad(): void {
    return;
  }
}

describe('Plugin SDK', (): void => {
  it('should export the language enum values', (): void => {
    expect(ELanguage.EN_US).toBe('en_US');
    expect(ELanguage.ZH_CN).toBe('zh_CN');
  });

  it('should provide a Plugin base class and IPlugin interface contract', (): void => {
    const instance: TestPlugin = new TestPlugin();
    expect(instance).toBeInstanceOf(Plugin);
    expect(instance).toBeInstanceOf(TestPlugin);
    expect(typeof instance.onLoad).toBe('function');
  });

  it('should accept optional interceptor priorities while keeping handlers optional', (): void => {
    const priorities: number[] = [];
    const registry: IPluginInterceptorRegistry = {
      send: (
        _handler: (event: ISendInterceptEvent) => void,
        options?: { priority?: number }
      ): (() => void) => {
        priorities.push(options?.priority ?? 0);
        return (): void => {};
      },
      listen: (
        _handler: (event: IListenInterceptEvent) => void,
        options?: { priority?: number }
      ): (() => void) => {
        priorities.push(options?.priority ?? 0);
        return (): void => {};
      }
    };
    registry.send((): void => {});
    registry.send((): void => {}, { priority: 5 });
    registry.listen((): void => {});
    registry.listen((): void => {}, { priority: -1 });
    expect(priorities).toEqual([0, 5, 0, -1]);
  });
});
