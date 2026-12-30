import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { IPluginDescriptor } from '../src/interfaces/IPluginDescriptor';
import { readPluginManifest } from '../src/service/plugin/pluginManifest';

describe('readPluginManifest', (): void => {
  let tempRoot: string;
  let pluginRoot: string;
  let manifestPath: string;

  beforeEach((): void => {
    tempRoot = mkdtempSync(join(tmpdir(), 'mcbbsmis-manifest-'));
    pluginRoot = join(tempRoot, 'sample');
    manifestPath = join(pluginRoot, 'manifest.json');
    mkdirSync(pluginRoot, { recursive: true });
  });

  afterEach((): void => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('loads required manifest fields and defaults the entry path', (): void => {
    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        version: [1, 0, 0],
        description: ''
      }),
      'utf8'
    );

    const descriptor: IPluginDescriptor = readPluginManifest(manifestPath);

    expect(descriptor).toEqual({
      id: 'sample-plugin',
      name: 'sample',
      version: [1, 0, 0],
      description: '',
      entry: 'index.ts',
      rootPath: pluginRoot,
      manifestPath,
      entryPath: join(pluginRoot, 'index.ts')
    });
  });

  it('reads explicit manifest fields', (): void => {
    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        version: [1, 2, 3],
        description: 'Sample plugin',
        entry: 'main.ts'
      }),
      'utf8'
    );

    expect(readPluginManifest(manifestPath)).toMatchObject({
      name: 'sample',
      version: [1, 2, 3],
      description: 'Sample plugin',
      entry: 'main.ts',
      entryPath: join(pluginRoot, 'main.ts')
    });
  });

  it('ignores the legacy main field', (): void => {
    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        version: [1, 0, 0],
        description: 'Sample plugin',
        main: 'legacy.ts'
      }),
      'utf8'
    );

    expect(readPluginManifest(manifestPath)).toMatchObject({
      entry: 'index.ts',
      entryPath: join(pluginRoot, 'index.ts')
    });
  });

  it('trims the id before using it as the plugin identity', (): void => {
    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: '  sample-plugin  ',
        name: 'sample',
        version: [1, 0, 0],
        description: ''
      }),
      'utf8'
    );

    expect(readPluginManifest(manifestPath)).toMatchObject({
      id: 'sample-plugin'
    });
  });

  it('rejects manifests without required fields or with an escaping entry path', (): void => {
    writeFileSync(manifestPath, JSON.stringify({}), 'utf8');
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'field "id"'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({ name: 'sample', description: 'Sample plugin' }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'field "id"'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: '   ',
        name: 'sample',
        version: [1, 0, 0],
        description: 'Sample plugin'
      }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'field "id" must be a non-empty string'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'bad id/with space',
        name: 'sample',
        version: [1, 0, 0],
        description: 'Sample plugin'
      }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'field "id" may only contain letters, digits, ".", "_" and "-"'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        description: 'Sample plugin'
      }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'field "version"'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        description: 'Sample plugin',
        version: ['1', 0, 0]
      }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'non-empty array of numbers'
    );

    writeFileSync(
      manifestPath,
      JSON.stringify({
        id: 'sample-plugin',
        name: 'sample',
        version: [1, 0, 0],
        description: 'Sample plugin',
        entry: '../outside.ts'
      }),
      'utf8'
    );
    expect((): IPluginDescriptor => readPluginManifest(manifestPath)).toThrow(
      'must resolve to a file inside'
    );
  });
});
