import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: (key: string): string => `translated:${key}`
    }
  }
}));

const loggerMocks = vi.hoisted((): { warn: ReturnType<typeof vi.fn> } => ({
  warn: vi.fn()
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    warn: loggerMocks.warn
  }
}));

import type { IPluginConfigStore } from '../src/interfaces/IPluginConfigStore';
import {
  createPluginConfigStoreFactory,
  resolvePluginConfigFilePath
} from '../src/service/plugin/pluginConfigStore';

describe('pluginConfigStore', (): void => {
  let tempRoot: string;
  let configsDirectory: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-plugin-config-'));
    configsDirectory = join(tempRoot, 'config', 'plugins');
    loggerMocks.warn.mockClear();
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('persists values under the plugin name and reloads them', (): void => {
    const store: IPluginConfigStore = createPluginConfigStoreFactory(
      'demo',
      configsDirectory
    ).createStore();

    expect(store.get('theme')).toBeUndefined();
    expect(store.has('theme')).toBe(false);
    store.set('theme', 'dark');
    store.set('nested', { count: 2, enabled: true });

    const configPath: string = join(configsDirectory, 'demo.json');
    expect(JSON.parse(readFileSync(configPath, 'utf8'))).toEqual({
      theme: 'dark',
      nested: { count: 2, enabled: true }
    });

    const reloaded: IPluginConfigStore = createPluginConfigStoreFactory(
      'demo',
      configsDirectory
    ).createStore();
    expect(reloaded.get('theme')).toBe('dark');
    expect(reloaded.has('nested')).toBe(true);
    expect(reloaded.all()).toEqual({
      theme: 'dark',
      nested: { count: 2, enabled: true }
    });

    const snapshot: Record<string, unknown> = reloaded.all();
    snapshot.theme = 'changed';
    expect(reloaded.get('theme')).toBe('dark');

    expect(reloaded.delete('theme')).toBe(true);
    expect(reloaded.delete('theme')).toBe(false);
    expect(reloaded.has('theme')).toBe(false);
    expect(JSON.parse(readFileSync(configPath, 'utf8'))).toEqual({
      nested: { count: 2, enabled: true }
    });
  });

  it('uses explicit config names with json extension handling', (): void => {
    const factory = createPluginConfigStoreFactory('demo', configsDirectory);
    const custom: IPluginConfigStore = factory.createStore('custom');
    custom.set('enabled', true);

    expect(
      JSON.parse(readFileSync(join(configsDirectory, 'custom.json'), 'utf8'))
    ).toEqual({ enabled: true });

    const withExtension: IPluginConfigStore = factory.createStore(
      'custom.json',
      'json'
    );
    expect(withExtension.get('enabled')).toBe(true);
    expect(resolvePluginConfigFilePath('custom', configsDirectory)).toBe(
      join(configsDirectory, 'custom.json')
    );
    expect(resolvePluginConfigFilePath('custom.json', configsDirectory)).toBe(
      join(configsDirectory, 'custom.json')
    );
  });

  it('sanitizes config names to keep files inside the plugin config directory', (): void => {
    const factory = createPluginConfigStoreFactory('demo', configsDirectory);
    const store: IPluginConfigStore = factory.createStore('../../outside');
    store.set('safe', true);

    const resolvedPath: string = resolve(
      resolvePluginConfigFilePath('../../outside', configsDirectory)
    );
    expect(dirname(resolvedPath)).toBe(resolve(configsDirectory));
    expect(resolvedPath.startsWith(resolve(configsDirectory))).toBe(true);
    expect(() => resolvePluginConfigFilePath('..', configsDirectory)).toThrow(
      'usable filename characters'
    );
  });

  it('rejects unsupported formats', (): void => {
    const factory = createPluginConfigStoreFactory('demo', configsDirectory);
    expect(() => factory.createStore('demo', 'yaml')).toThrow(
      'Unsupported plugin config format "yaml". Only "json" is supported.'
    );
    expect(() =>
      resolvePluginConfigFilePath('demo', configsDirectory, 'toml')
    ).toThrow(
      'Unsupported plugin config format "toml". Only "json" is supported.'
    );
  });

  it('tolerates missing files, invalid json, and non-object json', (): void => {
    mkdirSync(configsDirectory, { recursive: true });
    const configPath: string = join(configsDirectory, 'demo.json');
    const factory = createPluginConfigStoreFactory('demo', configsDirectory);
    expect(factory.createStore().all()).toEqual({});

    writeFileSync(configPath, '{invalid', 'utf8');
    const invalidStore: IPluginConfigStore = factory.createStore();
    expect(invalidStore.all()).toEqual({});
    expect(loggerMocks.warn).toHaveBeenCalledTimes(1);

    writeFileSync(configPath, JSON.stringify(['not', 'an', 'object']), 'utf8');
    expect(factory.createStore().all()).toEqual({});

    const recovered: IPluginConfigStore = factory.createStore();
    recovered.set('ok', 1);
    expect(JSON.parse(readFileSync(configPath, 'utf8'))).toEqual({ ok: 1 });
  });

  it('rejects values that cannot be serialized to json without changing the file', (): void => {
    const factory = createPluginConfigStoreFactory('demo', configsDirectory);
    const store: IPluginConfigStore = factory.createStore();
    store.set('kept', 'value');

    expect(() => store.set('bad', void 0)).toThrow(
      'Plugin configuration value for key "bad" is not JSON-serializable.'
    );
    expect(() => store.set('bad', () => 'nope')).toThrow(
      'Plugin configuration value for key "bad" is not JSON-serializable.'
    );
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() => store.set('bad', circular)).toThrow(
      'Plugin configuration value for key "bad" is not JSON-serializable'
    );
    expect(store.all()).toEqual({ kept: 'value' });
    expect(
      JSON.parse(readFileSync(join(configsDirectory, 'demo.json'), 'utf8'))
    ).toEqual({ kept: 'value' });
  });

  it('rejects empty keys', (): void => {
    const store: IPluginConfigStore = createPluginConfigStoreFactory(
      'demo',
      configsDirectory
    ).createStore();
    expect(() => store.get('   ')).toThrow(
      'Plugin configuration key must be a non-empty string.'
    );
    expect(() => store.set('', 1)).toThrow(
      'Plugin configuration key must be a non-empty string.'
    );
  });
});
