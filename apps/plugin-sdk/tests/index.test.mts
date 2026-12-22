import { describe, expect, it } from 'vitest';

import { ELanguage, Plugin } from '../src/index';

class TestPlugin extends Plugin {
  public onLoad(): void {
    return;
  }
}

describe('Plugin SDK', (): void => {
  it('should export the language enum values', (): void => {
    expect(ELanguage.EN_US).toBe('en_US');
    expect(ELanguage.ZH_CN).toBe('zh_CN');
  });

  it('should provide an extendable Plugin base class', (): void => {
    const instance: TestPlugin = new TestPlugin();
    expect(instance).toBeInstanceOf(Plugin);
    expect(typeof instance.onLoad).toBe('function');
  });
});
