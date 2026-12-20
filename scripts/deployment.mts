import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORY_ROOT: string = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..'
);
const TEMPLATE_DIRECTORY: string = join(
  REPOSITORY_ROOT,
  'templates',
  'production'
);
const OUTPUT_DIRECTORY: string = resolve(
  REPOSITORY_ROOT,
  process.env.DEPLOYMENT_OUTPUT_DIR ?? 'production'
);
const SKIP_BUILD: boolean =
  process.env.DEPLOYMENT_SKIP_BUILD === '1' ||
  process.env.DEPLOYMENT_SKIP_BUILD === 'true';
const SKIP_INSTALL_CHECK: boolean =
  process.env.DEPLOYMENT_SKIP_INSTALL_CHECK === '1' ||
  process.env.DEPLOYMENT_SKIP_INSTALL_CHECK === 'true';

interface ICopyEntry {
  source: string;
  destination: string;
  optional: boolean;
  skippedRootEntries: string[];
}

interface IPackageManifest {
  name?: string;
  version?: string;
  type?: string;
  main?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  [key: string]: unknown;
}

interface IProductionPackageManifest {
  name: string;
  version: string;
  private: true;
  type?: string;
  main?: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
}

function runCommand(
  command: string,
  args: string[],
  cwd: string = REPOSITORY_ROOT
): void {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit'
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `Command failed (${result.status ?? 'unknown'}): ${command} ${args.join(' ')}`
    );
  }
}

function runNpmCommand(args: string[], cwd: string): void {
  if (process.platform === 'win32') {
    runCommand(
      process.env.ComSpec ?? 'cmd.exe',
      ['/d', '/s', '/c', `npm ${args.join(' ')}`],
      cwd
    );
    return;
  }

  runCommand('npm', args, cwd);
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

function writeJsonFile(filePath: string, data: unknown): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function buildProduction(): void {
  if (SKIP_BUILD) {
    console.log('Skipping build because DEPLOYMENT_SKIP_BUILD is set.');
    return;
  }

  console.log('Building production artifacts...');
  if (process.platform === 'win32') {
    runCommand(process.env.ComSpec ?? 'cmd.exe', [
      '/d',
      '/s',
      '/c',
      'npm run build'
    ]);
    return;
  }

  runCommand('npm', ['run', 'build']);
}

function assertTemplate(): void {
  const requiredPaths: string[] = [
    'package.json',
    'turbo.json',
    'apps/client/next.config.mjs'
  ];

  for (const relativePath of requiredPaths) {
    const templatePath: string = join(TEMPLATE_DIRECTORY, relativePath);
    if (!existsSync(templatePath)) {
      throw new Error(
        `Missing production template file: templates/production/${relativePath}`
      );
    }
  }
}

function assertRequiredArtifacts(): void {
  const requiredPaths: string[] = [
    'apps/server/build/index.js',
    'apps/server/lib/index.d.ts',
    'apps/server/data/emojis.json',
    'apps/server/lang',
    'apps/server/proto/InteractWordV2.proto',
    'apps/client/.next/BUILD_ID'
  ];

  for (const relativePath of requiredPaths) {
    const sourcePath: string = join(REPOSITORY_ROOT, relativePath);
    if (!existsSync(sourcePath)) {
      throw new Error(
        `Missing required production artifact: ${relativePath}. Run the production build first.`
      );
    }
  }
}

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
  copyDirectoryContents(TEMPLATE_DIRECTORY, stagingDirectory);
  console.log('Copied templates/production -> staging');
}

function createRuntimeManifest(
  sourceManifest: IPackageManifest,
  scripts: Record<string, string>,
  options: { type?: string; main?: string } = {}
): IProductionPackageManifest {
  if (!sourceManifest.name || !sourceManifest.version) {
    throw new Error('Workspace package.json must define name and version.');
  }

  const manifest: IProductionPackageManifest = {
    name: sourceManifest.name,
    version: sourceManifest.version,
    private: true,
    scripts,
    dependencies: { ...(sourceManifest.dependencies ?? {}) }
  };

  if (options.type) {
    manifest.type = options.type;
  }
  if (options.main) {
    manifest.main = options.main;
  }

  return manifest;
}

function writeRuntimeManifests(stagingDirectory: string): void {
  const productionRootPath: string = join(stagingDirectory, 'package.json');
  const productionRoot: IPackageManifest =
    readJsonFile<IPackageManifest>(productionRootPath);
  const turboVersion: string | undefined =
    productionRoot.dependencies?.turbo ?? productionRoot.devDependencies?.turbo;
  if (!turboVersion) {
    throw new Error(
      'Production template package.json does not declare the turbo version.'
    );
  }

  if (productionRoot.devDependencies) {
    delete productionRoot.devDependencies.turbo;
    if (Object.keys(productionRoot.devDependencies).length === 0) {
      delete productionRoot.devDependencies;
    }
  }
  productionRoot.dependencies = {
    ...(productionRoot.dependencies ?? {}),
    turbo: turboVersion
  };
  writeJsonFile(productionRootPath, productionRoot);

  const serverSource: IPackageManifest = readJsonFile<IPackageManifest>(
    join(REPOSITORY_ROOT, 'apps', 'server', 'package.json')
  );
  const serverManifest: IProductionPackageManifest = createRuntimeManifest(
    serverSource,
    {
      start: 'node .',
      config: 'node . --configure-panel'
    },
    {
      type: serverSource.type ?? 'commonjs',
      main: serverSource.main ?? './build/index.js'
    }
  );
  writeJsonFile(
    join(stagingDirectory, 'apps', 'server', 'package.json'),
    serverManifest
  );

  const clientSource: IPackageManifest = readJsonFile<IPackageManifest>(
    join(REPOSITORY_ROOT, 'apps', 'client', 'package.json')
  );
  const clientManifest: IProductionPackageManifest = createRuntimeManifest(
    clientSource,
    {
      start: 'next start',
      config: 'next start'
    }
  );
  writeJsonFile(
    join(stagingDirectory, 'apps', 'client', 'package.json'),
    clientManifest
  );

  console.log('Generated production workspace manifests.');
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

function generateProductionLockfile(stagingDirectory: string): void {
  console.log('Generating production package-lock.json...');
  runNpmCommand(
    [
      'install',
      '--package-lock-only',
      '--ignore-scripts',
      '--omit=dev',
      '--no-audit',
      '--no-fund'
    ],
    stagingDirectory
  );
}

function removeNodeModulesDirectories(stagingDirectory: string): void {
  const nodeModulesPaths: string[] = [
    join(stagingDirectory, 'node_modules'),
    join(stagingDirectory, 'apps', 'server', 'node_modules'),
    join(stagingDirectory, 'apps', 'client', 'node_modules')
  ];

  for (const nodeModulesPath of nodeModulesPaths) {
    if (existsSync(nodeModulesPath)) {
      rmSync(nodeModulesPath, { recursive: true, force: true });
    }
  }
}

function validateProductionInstall(stagingDirectory: string): void {
  if (SKIP_INSTALL_CHECK) {
    console.log(
      'Skipping production install check because DEPLOYMENT_SKIP_INSTALL_CHECK is set.'
    );
    return;
  }

  console.log('Validating production dependencies with npm ci --omit=dev...');
  runNpmCommand(
    ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'],
    stagingDirectory
  );

  const turboPath: string = join(stagingDirectory, 'node_modules', 'turbo');
  const nextPath: string = join(stagingDirectory, 'node_modules', 'next');
  if (!existsSync(turboPath)) {
    throw new Error('Production installation is missing the turbo package.');
  }
  if (!existsSync(nextPath)) {
    throw new Error('Production installation is missing the next package.');
  }

  removeNodeModulesDirectories(stagingDirectory);
  console.log('Cleaned validation node_modules from staging directory.');
}

function publishOutput(stagingDirectory: string): void {
  const outputParent: string = dirname(OUTPUT_DIRECTORY);
  mkdirSync(outputParent, { recursive: true });

  const temporaryOutputDirectory: string = mkdtempSync(
    join(outputParent, `.${basename(OUTPUT_DIRECTORY)}-`)
  );
  rmSync(temporaryOutputDirectory, { recursive: true, force: true });

  try {
    cpSync(stagingDirectory, temporaryOutputDirectory, {
      recursive: true,
      force: true
    });

    rmSync(OUTPUT_DIRECTORY, { recursive: true, force: true });
    renameSync(temporaryOutputDirectory, OUTPUT_DIRECTORY);

    console.log(
      `Created deployment package: ${relative(REPOSITORY_ROOT, OUTPUT_DIRECTORY)}`
    );
  } catch (error: unknown) {
    rmSync(temporaryOutputDirectory, { recursive: true, force: true });
    throw error;
  }
}

function main(): void {
  if (!basename(OUTPUT_DIRECTORY)) {
    throw new Error(
      'DEPLOYMENT_OUTPUT_DIR must not point to a filesystem root.'
    );
  }
  if (OUTPUT_DIRECTORY === REPOSITORY_ROOT) {
    throw new Error('DEPLOYMENT_OUTPUT_DIR must not be the repository root.');
  }

  assertTemplate();
  buildProduction();
  assertRequiredArtifacts();

  const stagingDirectory: string = mkdtempSync(
    join(tmpdir(), 'mcbbsmis-staging-')
  );

  try {
    stageTemplate(stagingDirectory);
    stageArtifacts(stagingDirectory);
    writeRuntimeManifests(stagingDirectory);
    generateProductionLockfile(stagingDirectory);
    validateProductionInstall(stagingDirectory);
    publishOutput(stagingDirectory);
  } finally {
    rmSync(stagingDirectory, { recursive: true, force: true });
  }

  console.log('Deployment package is ready.');
  console.log('On the target host, install production dependencies and start:');
  console.log(
    `  cd ${relative(REPOSITORY_ROOT, OUTPUT_DIRECTORY).replace(/\\/g, '/')}`
  );
  console.log('  npm ci --omit=dev');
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
