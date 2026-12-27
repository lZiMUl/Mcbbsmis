import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  renameSync,
  rmSync,
  rmdirSync,
  unlinkSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import {
  basename,
  dirname,
  extname,
  join,
  relative,
  resolve,
  sep
} from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORY_ROOT: string = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..'
);
const TEMPLATE_CLI_DIRECTORY: string = join(
  REPOSITORY_ROOT,
  'templates',
  'productions',
  'cli'
);
const TEMPLATE_PLUGIN_SDK_DIRECTORY: string = join(
  REPOSITORY_ROOT,
  'templates',
  'productions',
  'plugin-sdk'
);
const CLI_OUTPUT_DIRECTORY: string = resolve(
  REPOSITORY_ROOT,
  'productions',
  'cli'
);
const PLUGIN_SDK_OUTPUT_DIRECTORY: string = resolve(
  REPOSITORY_ROOT,
  'productions',
  'plugin-sdk'
);

interface ICopyEntry {
  source: string;
  destination: string;
  optional: boolean;
  skippedRootEntries: string[];
}

interface IWorkspaceManifest {
  devDependencies?: Record<string, string>;
  [key: string]: unknown;
}

interface IClientExternalAlias {
  alias: string;
  packageName: string;
}

const CLIENT_EXTERNAL_TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.map',
  '.txt',
  '.html',
  '.rsc',
  '.meta'
]);

function shouldCopyEntry(
  sourceRoot: string,
  sourcePath: string,
  skippedRootEntries: string[]
): boolean {
  const relativePath: string = relative(sourceRoot, sourcePath);
  if (!relativePath) {
    return true;
  }

  const rootEntry: string = relativePath.split(sep)[0] ?? '';
  return !skippedRootEntries.includes(rootEntry);
}

function copyEntry(stagingDirectory: string, entry: ICopyEntry): void {
  const sourcePath: string = join(REPOSITORY_ROOT, entry.source);
  if (!existsSync(sourcePath)) {
    if (entry.optional) {
      return;
    }

    throw new Error(`Missing required deployment source: ${entry.source}`);
  }

  const destinationPath: string = join(stagingDirectory, entry.destination);
  mkdirSync(dirname(destinationPath), { recursive: true });
  cpSync(sourcePath, destinationPath, {
    recursive: true,
    force: true,
    filter: (currentSource: string): boolean =>
      shouldCopyEntry(sourcePath, currentSource, entry.skippedRootEntries)
  });
  console.log(`Copied ${entry.source} -> ${entry.destination}`);
}

function copyDirectoryContents(
  sourceDirectory: string,
  destinationDirectory: string
): void {
  mkdirSync(destinationDirectory, { recursive: true });
  for (const entry of readdirSync(sourceDirectory, {
    withFileTypes: true
  })) {
    const sourcePath: string = join(sourceDirectory, entry.name);
    const destinationPath: string = join(destinationDirectory, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryContents(sourcePath, destinationPath);
      continue;
    }

    cpSync(sourcePath, destinationPath, { force: true });
  }
}

function stageTemplate(stagingDirectory: string): void {
  copyDirectoryContents(TEMPLATE_CLI_DIRECTORY, stagingDirectory);
  console.log('Copied templates/productions/cli -> staging');
}

function stripDevDependencies(manifestPath: string): void {
  const manifest: IWorkspaceManifest = JSON.parse(
    readFileSync(manifestPath, 'utf8')
  ) as IWorkspaceManifest;
  delete manifest.devDependencies;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

function copyWorkspaceManifests(stagingDirectory: string): void {
  const entries: ICopyEntry[] = [
    {
      source: 'apps/server/package.json',
      destination: 'apps/server/package.json',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/client/package.json',
      destination: 'apps/client/package.json',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/client/next.config.ts',
      destination: 'apps/client/next.config.ts',
      optional: false,
      skippedRootEntries: []
    }
  ];

  for (const entry of entries) {
    copyEntry(stagingDirectory, entry);
  }

  stripDevDependencies(
    join(stagingDirectory, 'apps', 'server', 'package.json')
  );
  stripDevDependencies(
    join(stagingDirectory, 'apps', 'client', 'package.json')
  );
}

function resolveClientExternalPackageName(
  alias: string,
  targetPath: string
): string {
  const segments: string[] = targetPath
    .split(/[\\/]+/)
    .filter((segment: string): boolean => segment.length > 0);
  const nodeModulesIndex: number = segments.lastIndexOf('node_modules');
  if (nodeModulesIndex === -1) {
    throw new Error(
      `Cannot resolve client external alias ${alias} target: ${targetPath}`
    );
  }

  const packageSegment: string | undefined = segments[nodeModulesIndex + 1];
  if (packageSegment === void 0 || packageSegment.length === 0) {
    throw new Error(
      `Cannot resolve client external alias ${alias} target: ${targetPath}`
    );
  }
  if (packageSegment.startsWith('@')) {
    const scopedSegment: string | undefined = segments[nodeModulesIndex + 2];
    if (scopedSegment === void 0 || scopedSegment.length === 0) {
      throw new Error(
        `Cannot resolve client external alias ${alias} target: ${targetPath}`
      );
    }

    return `${packageSegment}/${scopedSegment}`;
  }

  return packageSegment;
}

function readDirectoryExternalPackageName(
  alias: string,
  entryPath: string
): string {
  const manifestPath: string = join(entryPath, 'package.json');
  if (!existsSync(manifestPath)) {
    throw new Error(
      `Cannot resolve client external alias ${alias}: missing ${manifestPath}`
    );
  }
  const manifest: { name?: unknown } = JSON.parse(
    readFileSync(manifestPath, 'utf8')
  ) as { name?: unknown };
  if (typeof manifest.name !== 'string' || manifest.name.length === 0) {
    throw new Error(
      `Cannot resolve client external alias ${alias}: missing package name in ${manifestPath}`
    );
  }

  return manifest.name;
}

function collectClientExternalAliases(
  nodeModulesPath: string
): IClientExternalAlias[] {
  const aliases: IClientExternalAlias[] = [];
  for (const entry of readdirSync(nodeModulesPath, { withFileTypes: true })) {
    const entryPath: string = join(nodeModulesPath, entry.name);
    const stats = lstatSync(entryPath);
    if (stats.isSymbolicLink()) {
      const resolvedTarget: string = resolve(
        dirname(entryPath),
        readlinkSync(entryPath)
      );
      aliases.push({
        alias: entry.name,
        packageName: resolveClientExternalPackageName(
          entry.name,
          resolvedTarget
        )
      });
      continue;
    }
    if (stats.isDirectory()) {
      aliases.push({
        alias: entry.name,
        packageName: readDirectoryExternalPackageName(entry.name, entryPath)
      });
      continue;
    }

    throw new Error(`Cannot resolve client external alias entry: ${entryPath}`);
  }

  return aliases.sort(
    (left: IClientExternalAlias, right: IClientExternalAlias): number =>
      right.alias.length - left.alias.length
  );
}

function isClientExternalTextFile(fileName: string): boolean {
  return CLIENT_EXTERNAL_TEXT_EXTENSIONS.has(extname(fileName).toLowerCase());
}

function replaceClientExternalAliases(
  directoryPath: string,
  aliases: IClientExternalAlias[]
): void {
  for (const entry of readdirSync(directoryPath, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      continue;
    }
    const entryPath: string = join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') {
        continue;
      }
      replaceClientExternalAliases(entryPath, aliases);
      continue;
    }
    if (!entry.isFile() || !isClientExternalTextFile(entry.name)) {
      continue;
    }

    const original: string = readFileSync(entryPath, 'utf8');
    let updated: string = original;
    for (const alias of aliases) {
      if (updated.includes(alias.alias)) {
        updated = updated.split(alias.alias).join(alias.packageName);
      }
    }
    if (updated !== original) {
      writeFileSync(entryPath, updated, 'utf8');
    }
  }
}

function removeClientExternalLink(linkPath: string): void {
  try {
    unlinkSync(linkPath);
  } catch {
    rmdirSync(linkPath);
  }
}

function removeStagedClientNodeModules(directoryPath: string): void {
  for (const entry of readdirSync(directoryPath, { withFileTypes: true })) {
    const entryPath: string = join(directoryPath, entry.name);
    const stats = lstatSync(entryPath);
    if (stats.isSymbolicLink()) {
      removeClientExternalLink(entryPath);
      continue;
    }
    if (stats.isDirectory()) {
      removeStagedClientNodeModules(entryPath);
      continue;
    }
    unlinkSync(entryPath);
  }
  rmdirSync(directoryPath);
}

function assertWorkspacePackageIntact(alias: IClientExternalAlias): void {
  const manifestPath: string = join(
    REPOSITORY_ROOT,
    'node_modules',
    ...alias.packageName.split('/'),
    'package.json'
  );
  if (!existsSync(manifestPath)) {
    throw new Error(
      `Workspace package missing after client external normalization: ${alias.packageName}`
    );
  }
}

function normalizeClientExternals(stagingDirectory: string): void {
  const nextDirectory: string = join(
    stagingDirectory,
    'apps',
    'client',
    '.next'
  );
  const nodeModulesPath: string = join(nextDirectory, 'node_modules');
  if (!existsSync(nodeModulesPath)) {
    console.log('No client external aliases to normalize.');
    return;
  }

  const aliases: IClientExternalAlias[] =
    collectClientExternalAliases(nodeModulesPath);
  replaceClientExternalAliases(nextDirectory, aliases);
  removeStagedClientNodeModules(nodeModulesPath);
  for (const alias of aliases) {
    assertWorkspacePackageIntact(alias);
  }
  console.log(
    `Normalized client external aliases: ${aliases
      .map(
        (alias: IClientExternalAlias): string =>
          `${alias.alias} -> ${alias.packageName}`
      )
      .join(', ')}`
  );
}

function stageArtifacts(stagingDirectory: string): void {
  const entries: ICopyEntry[] = [
    {
      source: 'README.md',
      destination: 'README.md',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'LICENSE',
      destination: 'LICENSE',
      optional: true,
      skippedRootEntries: []
    },
    {
      source: 'apps/server/build',
      destination: 'apps/server/build',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/server/lib',
      destination: 'apps/server/lib',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/server/data',
      destination: 'apps/server/data',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/server/lang',
      destination: 'apps/server/lang',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/server/proto',
      destination: 'apps/server/proto',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'plugins',
      destination: 'plugins',
      optional: true,
      skippedRootEntries: []
    },
    {
      source: 'apps/client/.next',
      destination: 'apps/client/.next',
      optional: false,
      skippedRootEntries: ['cache', 'diagnostics']
    },
    {
      source: 'apps/client/public',
      destination: 'apps/client/public',
      optional: true,
      skippedRootEntries: []
    }
  ];

  for (const entry of entries) {
    copyEntry(stagingDirectory, entry);
  }
}

function stagePluginSdk(stagingDirectory: string): void {
  const pluginSdkRoot: string = join(REPOSITORY_ROOT, 'apps', 'plugin-sdk');
  const entries: ICopyEntry[] = [
    {
      source: 'apps/plugin-sdk/build',
      destination: 'build',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'apps/plugin-sdk/lib',
      destination: 'lib',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'templates/productions/plugin-sdk/README.md',
      destination: 'README.md',
      optional: false,
      skippedRootEntries: []
    },
    {
      source: 'LICENSE',
      destination: 'LICENSE',
      optional: true,
      skippedRootEntries: []
    }
  ];

  if (!existsSync(pluginSdkRoot)) {
    throw new Error('Missing required deployment source: apps/plugin-sdk');
  }
  if (!existsSync(TEMPLATE_PLUGIN_SDK_DIRECTORY)) {
    throw new Error(
      'Missing required deployment template: templates/productions/plugin-sdk'
    );
  }

  copyDirectoryContents(TEMPLATE_PLUGIN_SDK_DIRECTORY, stagingDirectory);
  for (const entry of entries) {
    copyEntry(stagingDirectory, entry);
  }
}

function publishOutput(
  stagingDirectory: string,
  outputDirectory: string = CLI_OUTPUT_DIRECTORY
): void {
  const outputParent: string = dirname(outputDirectory);
  mkdirSync(outputParent, { recursive: true });
  const temporaryOutputDirectory: string = mkdtempSync(
    join(outputParent, `.${basename(outputDirectory)}-`)
  );
  rmSync(temporaryOutputDirectory, { recursive: true, force: true });

  try {
    cpSync(stagingDirectory, temporaryOutputDirectory, {
      recursive: true,
      force: true
    });

    rmSync(outputDirectory, { recursive: true, force: true });
    renameSync(temporaryOutputDirectory, outputDirectory);

    console.log(
      `Created deployment package: ${relative(REPOSITORY_ROOT, outputDirectory)}`
    );
  } catch (error: unknown) {
    rmSync(temporaryOutputDirectory, { recursive: true, force: true });
    throw error;
  }
}

function publishPluginSdk(): void {
  const stagingDirectory: string = mkdtempSync(
    join(tmpdir(), 'mcbbsmis-plugin-sdk-staging-')
  );

  try {
    stagePluginSdk(stagingDirectory);
    publishOutput(stagingDirectory, PLUGIN_SDK_OUTPUT_DIRECTORY);
  } finally {
    rmSync(stagingDirectory, { recursive: true, force: true });
  }
}

function runNpmInstall(workingDirectory: string): void {
  console.log('Installing production dependencies...');
  const isWindows: boolean = process.platform === 'win32';
  const command: string = isWindows
    ? (process.env.ComSpec ?? 'cmd.exe')
    : 'npm';
  const args: string[] = isWindows
    ? ['/d', '/s', '/c', 'npm install']
    : ['install'];
  const result = spawnSync(command, args, {
    cwd: workingDirectory,
    stdio: 'inherit'
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`npm install failed (${result.status ?? 'unknown'})`);
  }
}

function main(): void {
  if (!basename(CLI_OUTPUT_DIRECTORY)) {
    throw new Error(
      'DEPLOYMENT_OUTPUT_DIR must not point to a filesystem root.'
    );
  }
  if (CLI_OUTPUT_DIRECTORY === REPOSITORY_ROOT) {
    throw new Error('DEPLOYMENT_OUTPUT_DIR must not be the repository root.');
  }

  const stagingDirectory: string = mkdtempSync(
    join(tmpdir(), 'mcbbsmis-staging-')
  );

  try {
    stageTemplate(stagingDirectory);
    stageArtifacts(stagingDirectory);
    copyWorkspaceManifests(stagingDirectory);
    normalizeClientExternals(stagingDirectory);
    publishOutput(stagingDirectory);
    publishPluginSdk();
    runNpmInstall(CLI_OUTPUT_DIRECTORY);
  } finally {
    rmSync(stagingDirectory, { recursive: true, force: true });
  }

  console.log('Deployment package is ready.');
  console.log('On the target host, install production dependencies and start:');
  console.log(
    `  cd ${relative(REPOSITORY_ROOT, CLI_OUTPUT_DIRECTORY).replace(/\\/g, '/')}`
  );
  console.log('  npm install --omit=dev');
  console.log('  npm run start');
  console.log('Or open the configuration panel API mode with:');
  console.log('  npm run config');
}

try {
  main();
} catch (error: unknown) {
  const message: string =
    error instanceof Error ? error.message : String(error);
  console.error(`Deployment failed: ${message}`);
  process.exitCode = 1;
}
