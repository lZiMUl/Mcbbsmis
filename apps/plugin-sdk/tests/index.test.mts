import { describe, expect, it } from 'vitest';

import { ELanguage, Plugin } from '../src/index';
import type { IPlugin } from '../src/index';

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
});
