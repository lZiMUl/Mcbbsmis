import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { IPluginDiscoveryResult } from '../src/interfaces/IPluginDiscoveryResult';
import { discoverPlugins } from '../src/service/plugin/pluginDiscovery';

function writeManifest(
  pluginDirectory: string,
  manifest: Record<string, unknown>
): string {
  mkdirSync(pluginDirectory, { recursive: true });
  const manifestPath: string = join(pluginDirectory, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');
  return manifestPath;
}

describe('discoverPlugins', (): void => {
  let tempRoot: string;
  let pluginsRoot: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-discovery-'));
    pluginsRoot = join(tempRoot, 'plugins');
    mkdirSync(pluginsRoot, { recursive: true });
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('discovers nested manifests and skips node_modules', (): void => {
    writeManifest(join(pluginsRoot, 'nested', 'first'), {
      id: 'first-plugin',
      name: 'first',
      version: [1, 0, 0],
      description: 'First plugin'
    });
    writeManifest(join(pluginsRoot, 'second'), {
      id: 'second-plugin',
      name: 'second',
      version: [1, 0, 0],
      description: 'Second plugin'
    });
    writeManifest(join(pluginsRoot, 'node_modules', 'ignored'), {
      id: 'ignored-plugin',
      name: 'ignored',
      version: [1, 0, 0],
      description: 'Ignored plugin'
    });

    const result: IPluginDiscoveryResult = discoverPlugins(pluginsRoot);

    expect(result.errors).toEqual([]);
    expect(result.plugins.map((plugin): string => plugin.id)).toEqual([
      'first-plugin',
      'second-plugin'
    ]);
  });

  it('reports a duplicate id even when the names differ', (): void => {
    writeManifest(join(pluginsRoot, 'one'), {
      id: 'shared-id',
      name: 'first-name',
      version: [1, 0, 0],
      description: 'First plugin'
    });
    const duplicateManifestPath: string = writeManifest(
      join(pluginsRoot, 'two'),
      {
        id: 'SHARED-ID',
        name: 'second-name',
        version: [1, 0, 0],
        description: 'Second plugin'
      }
    );

    const result: IPluginDiscoveryResult = discoverPlugins(pluginsRoot);

    expect(result.plugins.map((plugin): string => plugin.name)).toEqual([
      'first-name'
    ]);
    expect(result.errors).toContainEqual({
      path: duplicateManifestPath,
      message: expect.stringContaining('Duplicate plugin id "SHARED-ID"')
    });
  });

  it('reports a duplicate name even when the ids differ', (): void => {
    writeManifest(join(pluginsRoot, 'one'), {
      id: 'first-id',
      name: 'shared-name',
      version: [1, 0, 0],
      description: 'First plugin'
    });
    const duplicateManifestPath: string = writeManifest(
      join(pluginsRoot, 'two'),
      {
        id: 'second-id',
        name: 'SHARED-NAME',
        version: [1, 0, 0],
        description: 'Second plugin'
      }
    );

    const result: IPluginDiscoveryResult = discoverPlugins(pluginsRoot);

    expect(result.plugins.map((plugin): string => plugin.id)).toEqual([
      'first-id'
    ]);
    expect(result.errors).toContainEqual({
      path: duplicateManifestPath,
      message: expect.stringContaining('Duplicate plugin name "SHARED-NAME"')
    });
  });

  it('reports duplicate ids, duplicate names and invalid manifests', (): void => {
    writeManifest(join(pluginsRoot, 'one'), {
      id: 'duplicate',
      name: 'duplicate',
      version: [1, 0, 0],
      description: 'First duplicate'
    });
    const duplicateManifestPath: string = writeManifest(
      join(pluginsRoot, 'two'),
      {
        id: 'duplicate',
        name: 'duplicate',
        version: [1, 0, 0],
        description: 'Second duplicate'
      }
    );
    const brokenDirectory: string = join(pluginsRoot, 'broken');
    mkdirSync(brokenDirectory, { recursive: true });
    const brokenManifestPath: string = join(brokenDirectory, 'manifest.json');
    writeFileSync(brokenManifestPath, '{invalid', 'utf8');

    const result: IPluginDiscoveryResult = discoverPlugins(pluginsRoot);

    expect(result.plugins).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors).toContainEqual({
      path: duplicateManifestPath,
      message: expect.stringContaining('Duplicate plugin id')
    });
    expect(result.errors).toContainEqual({
      path: brokenManifestPath,
      message: expect.stringContaining('Failed to parse plugin manifest')
    });
  });
});
