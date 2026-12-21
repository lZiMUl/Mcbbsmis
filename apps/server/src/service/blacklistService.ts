import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import Config from '../config';
import type { IBlacklistFilter } from '../interfaces/IBlacklistFilter';
import type { IBlacklistState } from '../interfaces/IBlacklistState';

function normalizeList(values: unknown): string[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const result: string[] = [];
  for (const value of values) {
    if (typeof value !== 'string') {
      continue;
    }
    const normalized: string = value.trim();
    if (normalized.length === 0) {
      continue;
    }
    if (
      result.some(
        (existing: string): boolean =>
          existing.toLowerCase() === normalized.toLowerCase()
      )
    ) {
      continue;
    }
    result.push(normalized);
  }
  return result;
}

function loadBlacklist(filePath: string): IBlacklistState {
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(filePath, {
        encoding: 'utf-8',
        flag: 'r'
      })
    );
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return { danmaku: [], users: [] };
    }
    const record: Record<string, unknown> = parsed as Record<string, unknown>;
    return {
      danmaku: normalizeList(record.danmaku),
      users: normalizeList(record.users)
    };
  } catch {
    return { danmaku: [], users: [] };
  }
}

function saveBlacklist(filePath: string, state: IBlacklistState): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(
    filePath,
    `${JSON.stringify(
      { danmaku: state.danmaku, users: state.users },
      null,
      2
    )}\n`,
    {
      encoding: 'utf-8',
      flag: 'w'
    }
  );
}

function sameValue(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

class BlacklistService implements IBlacklistFilter {
  private static INSTANCE: BlacklistService | undefined;

  private readonly filePath: string;
  private state: IBlacklistState | undefined;

  public constructor(filePath: string = Config.BLACKLIST_FILE_PATH) {
    this.filePath = filePath;
  }

  public static getInstance(): BlacklistService {
    const existing: BlacklistService | undefined = BlacklistService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: BlacklistService = new BlacklistService();
    BlacklistService.INSTANCE = created;
    return created;
  }

  public listDanmaku(): string[] {
    return [...this.getState().danmaku];
  }

  public listUsers(): string[] {
    return [...this.getState().users];
  }

  public addDanmaku(content: string): boolean {
    return this.addValue('danmaku', content);
  }

  public removeDanmaku(content: string): boolean {
    return this.removeValue('danmaku', content);
  }

  public addUser(name: string): boolean {
    return this.addValue('users', name);
  }

  public removeUser(name: string): boolean {
    return this.removeValue('users', name);
  }

  public isDanmakuBlocked(content: string): boolean {
    const normalized: string = content.toLowerCase();
    return this.getState().danmaku.some((keyword: string): boolean =>
      normalized.includes(keyword.toLowerCase())
    );
  }

  public isUserBlocked(name: string): boolean {
    const normalized: string = name.trim();
    if (normalized.length === 0) {
      return false;
    }
    return this.getState().users.some((user: string): boolean =>
      sameValue(user, normalized)
    );
  }

  public reload(): void {
    this.state = void 0;
  }

  private addValue(category: keyof IBlacklistState, value: string): boolean {
    const normalized: string = value.trim();
    if (normalized.length === 0) {
      return false;
    }
    const state: IBlacklistState = this.getState();
    const values: string[] = state[category];
    if (
      values.some((existing: string): boolean =>
        sameValue(existing, normalized)
      )
    ) {
      return false;
    }
    values.push(normalized);
    saveBlacklist(this.filePath, state);
    return true;
  }

  private removeValue(category: keyof IBlacklistState, value: string): boolean {
    const normalized: string = value.trim();
    if (normalized.length === 0) {
      return false;
    }
    const state: IBlacklistState = this.getState();
    const values: string[] = state[category];
    const index: number = values.findIndex((existing: string): boolean =>
      sameValue(existing, normalized)
    );
    if (index === -1) {
      return false;
    }
    values.splice(index, 1);
    saveBlacklist(this.filePath, state);
    return true;
  }

  private getState(): IBlacklistState {
    if (this.state === void 0) {
      this.state = loadBlacklist(this.filePath);
    }
    return this.state;
  }
}

export default BlacklistService;
