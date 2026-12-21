import { readFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

import type { IPluginDescriptor } from '../../interfaces/IPluginDescriptor';
import { getErrorMessage } from './pluginError';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(
  manifest: Record<string, unknown>,
  field: string
): string {
  const value: unknown = manifest[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `Plugin manifest field "${field}" must be a non-empty string.`
    );
  }
  return value.trim();
}

function readVersion(manifest: Record<string, unknown>): number[] {
  const value: unknown = manifest.version;
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(
      'Plugin manifest field "version" must be a non-empty array of numbers.'
    );
  }
  const values: unknown[] = value;
  const version: number[] = [];
  for (const item of values) {
    if (typeof item !== 'number' || !Number.isFinite(item)) {
      throw new Error(
        'Plugin manifest field "version" must be a non-empty array of numbers.'
      );
    }
    version.push(item);
  }
  return version;
}

function readString(manifest: Record<string, unknown>, field: string): string {
  const value: unknown = manifest[field];
  if (typeof value !== 'string') {
    throw new Error(`Plugin manifest field "${field}" must be a string.`);
  }
  return value.trim();
}

function readEntry(manifest: Record<string, unknown>): string {
  const fields: string[] = ['entra', 'entry', 'main'];
  for (const field of fields) {
    const value: unknown = manifest[field];
    if (value === void 0) {
      continue;
    }
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(
        `Plugin manifest field "${field}" must be a non-empty string.`
      );
    }
    return value.trim();
  }
  return 'index.js';
}

export function readPluginManifest(manifestPath: string): IPluginDescriptor {
  const resolvedManifestPath: string = resolve(manifestPath);
  const rootPath: string = dirname(resolvedManifestPath);

  let content: string;
  try {
    content = readFileSync(resolvedManifestPath, {
      encoding: 'utf-8',
      flag: 'r'
    });
  } catch (error: unknown) {
    throw new Error(`Failed to read plugin manifest: ${resolvedManifestPath}`, {
      cause: error
    });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error: unknown) {
    throw new Error(
      `Failed to parse plugin manifest: ${resolvedManifestPath}: ${getErrorMessage(error)}`,
      { cause: error }
    );
  }

  if (!isRecord(parsed)) {
    throw new Error(
      `Plugin manifest must be a JSON object: ${resolvedManifestPath}`
    );
  }

  const name: string = readRequiredString(parsed, 'name');
  const description: string = readString(parsed, 'description');
  const version: number[] = readVersion(parsed);
  const entra: string = readEntry(parsed);

  const entryPath: string = resolve(rootPath, entra);
  const relativeEntryPath: string = relative(rootPath, entryPath);
  if (
    relativeEntryPath.length === 0 ||
    relativeEntryPath === '..' ||
    relativeEntryPath.startsWith(`..${sep}`) ||
    isAbsolute(relativeEntryPath)
  ) {
    throw new Error(
      `Plugin entry path must resolve to a file inside ${rootPath}.`
    );
  }

  return {
    name,
    version,
    description,
    entra,
    rootPath,
    manifestPath: resolvedManifestPath,
    entryPath
  };
}
