import { EventEmitter } from 'node:events';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync
} from 'node:fs';
import { basename, extname, join } from 'node:path';

import pino, { DestinationStream } from 'pino';

interface IRotatingSonicBoom extends DestinationStream, EventEmitter {
  destroyed: boolean;
  reopen: (file?: string) => void;
  flush: (callback?: (error?: Error) => void) => void;
  end: () => void;
}

export interface IRotatingFileDestinationOptions {
  dir: string;
  baseName: string;
  maxSizeBytes: number;
  maxFiles: number;
  sync?: boolean;
}

export interface IRotatingFileDestination {
  stream: DestinationStream;
  sync: boolean;
  maxSizeBytes: number;
  maxFiles: number;
  flush: (callback?: (error?: Error) => void) => void;
  close: (callback?: (error?: Error) => void) => void;
  rotate: () => void;
  getFileSize: () => number;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatTimestamp(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}

function getFileSize(filePath: string): number {
  try {
    return statSync(filePath).size;
  } catch (error: unknown) {
    if (isMissingFileError(error)) {
      return 0;
    }
    throw error;
  }
}

function getRotationCandidates(
  dir: string,
  baseName: string
): Array<{ path: string; mtimeMs: number }> {
  const activePrefix: string = `${baseName}.`;
  const rotatedPrefix: string = `${baseName}-`;
  const extension: string = '.log';

  const candidates: Array<{ path: string; mtimeMs: number }> = [];
  for (const entry of readdirSync(dir)) {
    if (!entry.endsWith(extension)) {
      continue;
    }
    const stem: string = entry.slice(0, -extension.length);
    if (!stem.startsWith(activePrefix) && !stem.startsWith(rotatedPrefix)) {
      continue;
    }
    const fullPath: string = join(dir, entry);
    try {
      candidates.push({ path: fullPath, mtimeMs: statSync(fullPath).mtimeMs });
    } catch {
      // Ignore files that disappeared during the directory scan.
    }
  }

  return candidates.sort(
    (
      left: { path: string; mtimeMs: number },
      right: { path: string; mtimeMs: number }
    ): number =>
      basename(left.path).localeCompare(basename(right.path)) ||
      left.mtimeMs - right.mtimeMs
  );
}

function pruneRotatedFiles(
  dir: string,
  baseName: string,
  maxFiles: number
): void {
  const rotatedPrefix: string = `${baseName}-`;
  const extension: string = '.log';
  const rotated: Array<{ path: string; mtimeMs: number }> =
    getRotationCandidates(dir, baseName)
      .filter(
        (candidate: { path: string; mtimeMs: number }): boolean =>
          basename(candidate.path).startsWith(rotatedPrefix) &&
          extname(candidate.path) === extension
      )
      .sort(
        (
          left: { path: string; mtimeMs: number },
          right: { path: string; mtimeMs: number }
        ): number =>
          left.mtimeMs - right.mtimeMs ||
          basename(left.path).localeCompare(basename(right.path))
      );

  while (rotated.length > maxFiles) {
    const oldest: { path: string; mtimeMs: number } | undefined =
      rotated.shift();
    if (!oldest) {
      break;
    }
    try {
      unlinkSync(oldest.path);
    } catch (error: unknown) {
      if (!isMissingFileError(error)) {
        throw error;
      }
    }
  }
}

export function createRotatingFileDestination(
  options: IRotatingFileDestinationOptions
): IRotatingFileDestination {
  const { dir, baseName, maxSizeBytes, maxFiles, sync = false } = options;
  mkdirSync(dir, { recursive: true });

  const activePath: string = join(dir, `${baseName}-active.log`);
  // Let SonicBoom own the file descriptor so reopen() can swap it safely.
  const stream: IRotatingSonicBoom = pino.destination({
    dest: activePath,
    sync,
    minLength: 1,
    mkdir: true
  }) as unknown as IRotatingSonicBoom;

  let lastRotationStamp: string = '';
  let rotationSequence: number = 0;
  let rotating: boolean = false;
  let reopening: boolean = false;
  const pendingTasks: Array<() => void> = [];

  function resumePendingTasks(): void {
    while (pendingTasks.length > 0) {
      const task: (() => void) | undefined = pendingTasks.shift();
      task?.();
    }
  }

  function waitForIdle(task: () => void): void {
    if (rotating || reopening) {
      pendingTasks.push(task);
      return;
    }
    task();
  }

  function handleReady(): void {
    if (!reopening) {
      return;
    }
    reopening = false;
    // Defer so SonicBoom finishes its own post-ready work before we flush.
    process.nextTick((): void => resumePendingTasks());
  }

  function handleStreamError(): void {
    if (!reopening) {
      return;
    }
    reopening = false;
    resumePendingTasks();
  }

  stream.on('ready', handleReady);
  stream.on('error', handleStreamError);

  function archiveActiveFile(): void {
    let stamp: string = formatTimestamp(new Date());
    if (stamp === lastRotationStamp) {
      rotationSequence += 1;
      stamp = `${stamp}-${rotationSequence}`;
    } else {
      lastRotationStamp = stamp;
      rotationSequence = 0;
    }

    const rotatedPath: string = join(dir, `${baseName}-${stamp}.log`);
    const collisionPath: string = join(
      dir,
      `${baseName}-${stamp}-${Date.now()}.log`
    );
    const targetPath: string = existsSync(rotatedPath)
      ? collisionPath
      : rotatedPath;
    renameSync(activePath, targetPath);
    pruneRotatedFiles(dir, baseName, maxFiles);
  }

  function finishRotation(): void {
    try {
      if (getFileSize(activePath) > 0) {
        archiveActiveFile();
        if (!stream.destroyed) {
          reopening = true;
          stream.reopen(activePath);
        }
      }
    } catch (error: unknown) {
      rotating = false;
      reopening = false;
      resumePendingTasks();
      stream.emit('error', error);
      return;
    }
    rotating = false;
    if (!reopening) {
      resumePendingTasks();
    }
  }

  function rotate(): void {
    waitForIdle((): void => {
      if (rotating || stream.destroyed) {
        return;
      }
      rotating = true;

      // SonicBoom emits 'drain' once every async fs.write has reached the fd.
      stream.once('drain', (): void => finishRotation());
      // Pass a callback so SonicBoom schedules a write/drain even while opening.
      stream.flush((): void => {});
    });
  }

  function onWrite(): void {
    if (!rotating && getFileSize(activePath) >= maxSizeBytes) {
      rotate();
    }
  }
  stream.on('write', onWrite);

  function flush(callback?: (error?: Error) => void): void {
    waitForIdle((): void => {
      if (!callback) {
        stream.flush();
        return;
      }
      stream.flush((error?: Error): void => {
        if (error) {
          callback(error);
          return;
        }
        waitForIdle((): void => callback());
      });
    });
  }

  function finishClose(callback?: (error?: Error) => void): void {
    if (callback) {
      stream.once('close', (): void => callback());
    }
    stream.end();
  }

  function close(callback?: (error?: Error) => void): void {
    stream.off('write', onWrite);
    waitForIdle((): void => finishClose(callback));
  }

  return {
    stream,
    sync,
    maxSizeBytes,
    maxFiles,
    flush,
    close,
    rotate,
    getFileSize: (): number => getFileSize(activePath)
  };
}
