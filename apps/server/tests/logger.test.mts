import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import pino, { SonicBoom } from 'pino';
import { afterEach, describe, expect, it } from 'vitest';

import { LOGGER } from '../src/utils/logger';
import {
  createRotatingFileDestination,
  IRotatingFileDestination
} from '../src/utils/rotatingFileDestination';

const tempDirs: string[] = [];
const destinations: IRotatingFileDestination[] = [];

function createTempDir(): string {
  const dir: string = mkdtempSync(join(tmpdir(), 'mcbbsmis-logger-test-'));
  tempDirs.push(dir);
  return dir;
}

function createDestination(
  dir: string,
  maxSizeBytes: number,
  maxFiles: number
): IRotatingFileDestination {
  const destination: IRotatingFileDestination = createRotatingFileDestination({
    dir,
    baseName: 'test-server',
    maxSizeBytes,
    maxFiles,
    sync: false
  });
  destinations.push(destination);
  return destination;
}

function flushAsync(destination: IRotatingFileDestination): Promise<void> {
  return new Promise((done: () => void, fail: (error: Error) => void): void => {
    destination.flush((error?: Error): void => {
      if (error) {
        fail(error);
        return;
      }
      done();
    });
  });
}

function closeAsync(destination: IRotatingFileDestination): Promise<void> {
  return new Promise((done: () => void, fail: (error: Error) => void): void => {
    destination.close((error?: Error): void => {
      if (error) {
        fail(error);
        return;
      }
      done();
    });
  });
}

function listRotateLogs(dir: string): string[] {
  return readdirSync(dir)
    .filter(
      (name: string): boolean =>
        name.startsWith('test-server-') && name.endsWith('.log')
    )
    .sort();
}

afterEach((): void => {
  while (destinations.length > 0) {
    const destination: IRotatingFileDestination | undefined =
      destinations.pop();
    if (destination && !destination.stream.destroyed) {
      destination.close();
    }
  }
  while (tempDirs.length > 0) {
    const dir: string | undefined = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('LoggerUtils', (): void => {
  it('should stay silent under the Vitest environment', (): void => {
    expect(process.env.VITEST).toBeTruthy();
    expect(LOGGER.level).toBe('silent');
  });

  it('should use an async file destination by default', async (): Promise<void> => {
    const dir: string = createTempDir();
    const destination: IRotatingFileDestination = createDestination(
      dir,
      1024,
      5
    );
    const stream: SonicBoom = destination.stream as SonicBoom;

    await flushAsync(destination);

    expect(destination.sync).toBe(false);
    expect(stream.sync).toBe(false);
    expect(existsSync(join(dir, 'test-server-active.log'))).toBe(true);
  });

  it('should write log lines to the active file asynchronously', async (): Promise<void> => {
    const dir: string = createTempDir();
    const destination: IRotatingFileDestination = createDestination(
      dir,
      1024 * 1024,
      5
    );
    const logger: pino.Logger = pino({ level: 'info' }, destination.stream);

    logger.info('first async log line');
    await flushAsync(destination);

    const content: string = readFileSync(
      join(dir, 'test-server-active.log'),
      'utf8'
    );
    expect(content).toContain('first async log line');
  });

  it('should rotate when the active file exceeds the size threshold', async (): Promise<void> => {
    const dir: string = createTempDir();
    // A single log line is ~100 bytes, so a 110-byte threshold triggers rotation after ~2 lines.
    const destination: IRotatingFileDestination = createDestination(
      dir,
      110,
      5
    );
    const logger: pino.Logger = pino({ level: 'info' }, destination.stream);

    for (let i: number = 0; i < 30; i += 1) {
      logger.info(
        `rotation payload ${String(i).padStart(2, '0')} ${'x'.repeat(60)}`
      );
    }
    await flushAsync(destination);

    const files: string[] = listRotateLogs(dir);
    expect(files.length).toBeGreaterThan(1);
    expect(files).toContain('test-server-active.log');
    expect(
      files.some((name: string): boolean => name !== 'test-server-active.log')
    ).toBe(true);
    expect(destination.getFileSize()).toBeLessThan(110);
  });

  it('should prune old rotated files to the retention limit', async (): Promise<void> => {
    const dir: string = createTempDir();
    const destination: IRotatingFileDestination = createDestination(
      dir,
      110,
      3
    );
    const logger: pino.Logger = pino({ level: 'info' }, destination.stream);

    for (let i: number = 0; i < 60; i += 1) {
      logger.info(
        `retention payload ${String(i).padStart(2, '0')} ${'y'.repeat(60)}`
      );
    }
    await flushAsync(destination);

    const rotated: string[] = listRotateLogs(dir).filter(
      (name: string): boolean => name !== 'test-server-active.log'
    );
    expect(rotated.length).toBeGreaterThan(0);
    expect(rotated.length).toBeLessThanOrEqual(3);
    expect(listRotateLogs(dir).length).toBeLessThanOrEqual(4);
  });

  it('should prune pre-existing rotated files from previous startups', async (): Promise<void> => {
    const dir: string = createTempDir();
    const oldNames: string[] = [
      'test-server-2020-01-01-00-00-00.log',
      'test-server-2020-01-01-00-00-01.log',
      'test-server-2020-01-01-00-00-02.log',
      'test-server-2020-01-01-00-00-03.log'
    ];
    for (const name of oldNames) {
      writeFileSync(join(dir, name), 'old log line\n');
    }

    const destination: IRotatingFileDestination = createDestination(
      dir,
      1024 * 1024,
      2
    );
    writeFileSync(
      join(dir, 'test-server-active.log'),
      'current startup line\n'
    );
    destination.rotate();
    await flushAsync(destination);

    const rotated: string[] = listRotateLogs(dir).filter(
      (name: string): boolean => name !== 'test-server-active.log'
    );
    expect(rotated.length).toBe(2);
    expect(rotated).not.toContain(oldNames[0]);
    expect(rotated).not.toContain(oldNames[1]);
    expect(existsSync(resolve(dir, 'test-server-active.log'))).toBe(true);
  });

  it('should resolve flush without error when flushing during rotation', async (): Promise<void> => {
    const dir: string = createTempDir();
    const destination: IRotatingFileDestination = createDestination(
      dir,
      110,
      5
    );
    const logger: pino.Logger = pino({ level: 'info' }, destination.stream);

    for (let iteration: number = 0; iteration < 15; iteration += 1) {
      for (let i: number = 0; i < 10; i += 1) {
        logger.info(
          `race payload ${String(iteration).padStart(2, '0')}-${String(i).padStart(2, '0')} ${'z'.repeat(60)}`
        );
      }
      await flushAsync(destination);
    }

    expect(destination.getFileSize()).toBeLessThan(110);
  });

  it('should flush buffered data and close the stream on cleanup', async (): Promise<void> => {
    const dir: string = createTempDir();
    const destination: IRotatingFileDestination = createDestination(
      dir,
      1024 * 1024,
      5
    );
    const logger: pino.Logger = pino({ level: 'info' }, destination.stream);

    logger.info('line written before close');
    await closeAsync(destination);

    expect((destination.stream as SonicBoom).destroyed).toBe(true);
    const content: string = readFileSync(
      join(dir, 'test-server-active.log'),
      'utf8'
    );
    expect(content).toContain('line written before close');
  });
});
