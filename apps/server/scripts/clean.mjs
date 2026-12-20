import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const targets = ['build', 'lib', 'docs', 'logs', 'tsconfig.tsbuildinfo'];

for (const target of targets) {
  fs.rmSync(path.join(serverRoot, target), { recursive: true, force: true });
  console.log(`removed ${target}`);
}
