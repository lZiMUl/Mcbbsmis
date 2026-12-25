import { existsSync, rmSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORY_ROOT: string = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..'
);

const CLEAN_TARGETS: ReadonlyArray<string> = [
  'productions',
  'apps/client/.next',
  'apps/client/.turbo',
  'apps/client/docs',
  'apps/plugin-sdk/.turbo',
  'apps/plugin-sdk/build',
  'apps/plugin-sdk/lib',
  'apps/plugin-sdk/tsconfig.tsbuildinfo',
  'apps/server/.turbo',
  'apps/server/build',
  'apps/server/lib',
  'apps/server/tsconfig.tsbuildinfo'
];

function isWithinRepository(targetPath: string): boolean {
  const relativePath: string = relative(REPOSITORY_ROOT, targetPath);
  return (
    relativePath.length > 0 &&
    relativePath !== '..' &&
    !relativePath.startsWith(`..${sep}`) &&
    !isAbsolute(relativePath)
  );
}

function main(): void {
  let removed: number = 0;
  let notFound: number = 0;
  for (const target of CLEAN_TARGETS) {
    const targetPath: string = resolve(REPOSITORY_ROOT, target);
    if (!isWithinRepository(targetPath)) {
      throw new Error(`Refusing to clean path outside repository: ${target}`);
    }
    if (!existsSync(targetPath)) {
      notFound += 1;
      console.log(`Not found: ${target}`);
      continue;
    }
    rmSync(targetPath, { recursive: true, force: true });
    removed += 1;
    console.log(`Removed: ${target}`);
  }
  console.log(`Clean complete: ${removed} removed, ${notFound} not found.`);
}

try {
  main();
} catch (error: unknown) {
  const message: string =
    error instanceof Error ? error.message : String(error);
  console.error(`Clean failed: ${message}`);
  process.exitCode = 1;
}
