import { describe, expect, it } from 'vitest';

import { ELanguage } from '../src/index';
import type { Plugin } from '../src/index';

class TestPlugin implements Plugin {
  public onLoad(): void {
    return;
  }
}

describe('Plugin SDK', (): void => {
  it('should export the language enum values', (): void => {
    expect(ELanguage.EN_US).toBe('en_US');
    expect(ELanguage.ZH_CN).toBe('zh_CN');
  });

  it('should provide a Plugin interface contract', (): void => {
    const instance: TestPlugin = new TestPlugin();
    expect(instance).toBeInstanceOf(TestPlugin);
    expect(typeof instance.onLoad).toBe('function');
  });
});
