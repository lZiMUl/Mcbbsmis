#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REQUESTED = process.argv[2];
const SCRIPT_NAME = REQUESTED === 'config' ? 'config' : 'start';

if (REQUESTED === '--help' || REQUESTED === '-h') {
  console.log('Usage: mcbbsmis [config]');
  console.log('  mcbbsmis         start the service (npm run start)');
  console.log(
    '  mcbbsmis config  start the configuration panel (npm run config)'
  );
  process.exit(0);
}

const command = `npm run ${SCRIPT_NAME}`;
const child = spawn(command, {
  cwd: PACKAGE_ROOT,
  stdio: 'inherit',
  shell: true
});

child.on('error', error => {
  console.error(`Failed to run npm run ${SCRIPT_NAME}: ${error.message}`);
  process.exitCode = 1;
});

child.on('exit', code => {
  process.exitCode = code ?? 1;
});
