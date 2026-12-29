#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PANEL_ROOT = join(PACKAGE_ROOT, 'packages', 'panel');
const require = createRequire(join(PANEL_ROOT, 'package.json'));
const NEXT_BIN = require.resolve('next/dist/bin/next');

const panel = spawn(process.execPath, [NEXT_BIN, 'start'], {
  cwd: PANEL_ROOT,
  stdio: ['ignore', 'ignore', 'inherit']
});

const core = spawn('npm run config -w @lzimul/mcbbsmis-core', {
  cwd: PACKAGE_ROOT,
  stdio: 'inherit',
  shell: true
});

core.on('error', error => {
  console.error(`Failed to run config: ${error.message}`);
  process.exitCode = 1;
  if (!panel.killed) panel.kill();
});

core.on('exit', (code, signal) => {
  if (!panel.killed) panel.kill();
  const coreCode = code ?? (signal ? 1 : 0);
  process.exitCode = coreCode !== 0 ? coreCode : process.exitCode || 0;
});

panel.on('error', error => {
  console.error(`Failed to start panel: ${error.message}`);
  process.exitCode = 1;
});

panel.on('exit', code => {
  if (core.exitCode === null && core.signalCode === null && code) {
    process.exitCode = code;
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!core.killed) core.kill(signal);
    if (!panel.killed) panel.kill(signal);
  });
}
