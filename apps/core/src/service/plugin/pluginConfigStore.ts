import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { dirname, join } from 'node:path';

import Config from '../../config';
import type { IPluginConfigStore } from '../../interfaces/IPluginConfigStore';
import type { IPluginConfigStoreFactory } from '../../interfaces/IPluginConfigStoreFactory';
import { formatMessage } from '../../utils/formatMessage';
import { LOGGER } from '../../utils/logger';
import { getErrorMessage } from './pluginError';

let tempFileCounter: number = 0;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMissingFileError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'ENOENT'
  );
}

function copyConfig(source: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    Object.defineProperty(copy, key, {
      value: source[key],
      enumerable: true,
      configurable: true,
      writable: true
    });
  }
  return copy;
}

function sanitizeConfigFileName(rawName: string, format: string): string {
  const trimmedName: string = rawName.trim();
  if (trimmedName.length === 0) {
    throw new Error('Plugin config name must be a non-empty string.');
  }
  const suffix: string = `.${format}`;
  const hasSuffix: boolean = trimmedName.toLowerCase().endsWith(suffix);
  const baseName: string = hasSuffix
    ? trimmedName.slice(0, trimmedName.length - suffix.length)
    : trimmedName;
  const sanitizedBase: string = baseName
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .replace(/\.+$/, '');
  if (sanitizedBase.length === 0) {
    throw new Error(
      `Plugin config name "${rawName}" does not contain any usable filename characters.`
    );
  }
  return `${sanitizedBase}${suffix}`;
}

function assertSupportedFormat(format: string): void {
  if (format !== 'json') {
    throw new Error(
      `Unsupported plugin config format "${format}". Only "json" is supported.`
    );
  }
}

function assertConfigKey(key: string): void {
  if (typeof key !== 'string' || key.trim().length === 0) {
    throw new Error('Plugin configuration key must be a non-empty string.');
  }
}

function normalizeConfigValue(key: string, value: unknown): unknown {
  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(value);
  } catch (error: unknown) {
    throw new Error(
      `Plugin configuration value for key "${key}" is not JSON-serializable: ${getErrorMessage(error)}`,
      { cause: error }
    );
  }
  if (serialized === void 0) {
    throw new Error(
      `Plugin configuration value for key "${key}" is not JSON-serializable.`
    );
  }
  return JSON.parse(serialized) as unknown;
}

export function resolvePluginConfigFilePath(
  rawName: string,
  configsDirPath: string,
  format: string = 'json'
): string {
  assertSupportedFormat(format);
  const fileName: string = sanitizeConfigFileName(rawName, format);
  return join(configsDirPath, fileName);
}

function loadPluginConfig(filePath: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(filePath, {
        encoding: 'utf-8',
        flag: 'r'
      })
    );
    if (!isRecord(parsed)) {
      return {};
    }
    return copyConfig(parsed);
  } catch (error: unknown) {
    if (isMissingFileError(error)) {
      return {};
    }
    LOGGER.warn(formatMessage(Config.LANGUAGE.translate('170'), [filePath]));
    return {};
  }
}

function savePluginConfig(
  filePath: string,
  data: Record<string, unknown>
): void {
  mkdirSync(dirname(filePath), { recursive: true });
  tempFileCounter += 1;
  const tempFilePath: string = `${filePath}.${process.pid}.${tempFileCounter}.tmp`;
  try {
    writeFileSync(tempFilePath, `${JSON.stringify(data, null, 2)}\n`, {
      encoding: 'utf-8',
      flag: 'w'
    });
    renameSync(tempFilePath, filePath);
  } catch (error: unknown) {
    try {
      rmSync(tempFilePath, { force: true });
    } catch {
      // Best-effort cleanup of the temporary file.
    }
    throw error;
  }
}

export function createPluginConfigStore(
  configFilePath: string
): IPluginConfigStore {
  let data: Record<string, unknown> | null = null;

  function getLoadedConfig(): Record<string, unknown> {
    if (data === null) {
      data = loadPluginConfig(configFilePath);
    }
    return data;
  }

  return {
    get(key: string): unknown {
      assertConfigKey(key);
      const config: Record<string, unknown> = getLoadedConfig();
      return Object.prototype.hasOwnProperty.call(config, key)
        ? config[key]
        : void 0;
    },
    set(key: string, value: unknown): void {
      assertConfigKey(key);
      const normalizedValue: unknown = normalizeConfigValue(key, value);
      const nextConfig: Record<string, unknown> = copyConfig(getLoadedConfig());
      Object.defineProperty(nextConfig, key, {
        value: normalizedValue,
        enumerable: true,
        configurable: true,
        writable: true
      });
      savePluginConfig(configFilePath, nextConfig);
      data = nextConfig;
    },
    has(key: string): boolean {
      assertConfigKey(key);
      return Object.prototype.hasOwnProperty.call(getLoadedConfig(), key);
    },
    delete(key: string): boolean {
      assertConfigKey(key);
      if (!Object.prototype.hasOwnProperty.call(getLoadedConfig(), key)) {
        return false;
      }
      const nextConfig: Record<string, unknown> = copyConfig(getLoadedConfig());
      delete nextConfig[key];
      savePluginConfig(configFilePath, nextConfig);
      data = nextConfig;
      return true;
    },
    all(): Record<string, unknown> {
      return copyConfig(getLoadedConfig());
    }
  };
}

export function createPluginConfigStoreFactory(
  pluginName: string,
  configsDirPath: string
): IPluginConfigStoreFactory {
  return {
    createStore(name?: string, format?: string): IPluginConfigStore {
      const resolvedName: string = name ?? pluginName;
      const resolvedFormat: string = format ?? 'json';
      const filePath: string = resolvePluginConfigFilePath(
        resolvedName,
        configsDirPath,
        resolvedFormat
      );
      return createPluginConfigStore(filePath);
    }
  };
}
