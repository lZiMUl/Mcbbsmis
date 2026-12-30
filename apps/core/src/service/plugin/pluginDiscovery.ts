import { existsSync, readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join, resolve } from 'node:path';

import type { IPluginDescriptor } from '../../interfaces/IPluginDescriptor';
import type { IPluginDiscoveryResult } from '../../interfaces/IPluginDiscoveryResult';
import { getErrorMessage } from './pluginError';
import { readPluginManifest } from './pluginManifest';

function scanDirectory(
  directoryPath: string,
  result: IPluginDiscoveryResult,
  seenIds: Map<string, string>,
  seenNames: Map<string, string>
): void {
  let entries: Dirent[];
  try {
    entries = readdirSync(directoryPath, { withFileTypes: true }).sort(
      (left: Dirent, right: Dirent): number =>
        left.name.localeCompare(right.name)
    );
  } catch (error: unknown) {
    result.errors.push({
      path: directoryPath,
      message: getErrorMessage(error)
    });
    return;
  }

  const manifestEntry: Dirent | undefined = entries.find(
    (entry: Dirent): boolean => entry.isFile() && entry.name === 'manifest.json'
  );
  if (manifestEntry) {
    const manifestPath: string = join(directoryPath, manifestEntry.name);
    try {
      const descriptor: IPluginDescriptor = readPluginManifest(manifestPath);
      const idKey: string = descriptor.id.toLowerCase();
      const nameKey: string = descriptor.name.toLowerCase();
      const existingIdManifestPath: string | undefined = seenIds.get(idKey);
      const existingNameManifestPath: string | undefined =
        seenNames.get(nameKey);
      if (existingIdManifestPath !== void 0) {
        result.errors.push({
          path: manifestPath,
          message: `Duplicate plugin id "${descriptor.id}"; already defined at ${existingIdManifestPath}`
        });
      } else if (existingNameManifestPath !== void 0) {
        result.errors.push({
          path: manifestPath,
          message: `Duplicate plugin name "${descriptor.name}"; already defined at ${existingNameManifestPath}`
        });
      } else {
        seenIds.set(idKey, manifestPath);
        seenNames.set(nameKey, manifestPath);
        result.plugins.push(descriptor);
      }
    } catch (error: unknown) {
      result.errors.push({
        path: manifestPath,
        message: getErrorMessage(error)
      });
    }
  }

  for (const entry of entries) {
    if (
      !entry.isDirectory() ||
      entry.name === 'node_modules' ||
      entry.name.startsWith('.')
    ) {
      continue;
    }
    scanDirectory(join(directoryPath, entry.name), result, seenIds, seenNames);
  }
}

export function discoverPlugins(
  pluginsDirectoryPath: string
): IPluginDiscoveryResult {
  const result: IPluginDiscoveryResult = {
    plugins: [],
    errors: []
  };
  const directoryPath: string = resolve(pluginsDirectoryPath);
  if (!existsSync(directoryPath)) {
    return result;
  }

  scanDirectory(
    directoryPath,
    result,
    new Map<string, string>(),
    new Map<string, string>()
  );
  return result;
}
