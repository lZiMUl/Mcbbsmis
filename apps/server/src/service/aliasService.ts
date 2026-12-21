import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import Config from '../config';
import { EAliasAddResult } from '../enums/EAliasAddResult';
import type { IAliasEntry } from '../interfaces/IAliasEntry';
import type { IAliasState } from '../interfaces/IAliasState';

const BUILTIN_ALIASES: Readonly<Record<string, string>> = {
  h: 'help',
  s: 'send',
  c: 'config',
  k: 'keyword',
  p: 'plugin'
};

const COMMAND_NAMES: ReadonlyArray<string> = [
  'help',
  'send',
  'config',
  'keyword',
  'plugin'
];

function sameValue(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

function isKnownCommand(command: string): boolean {
  return COMMAND_NAMES.includes(command.trim().toLowerCase());
}

function isReservedAlias(alias: string): boolean {
  const normalized: string = alias.trim().toLowerCase();
  return (
    BUILTIN_ALIASES[normalized] !== void 0 || COMMAND_NAMES.includes(normalized)
  );
}

function normalizeAliases(values: unknown): IAliasEntry[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const result: IAliasEntry[] = [];
  for (const value of values) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      continue;
    }
    const record: Record<string, unknown> = value as Record<string, unknown>;
    if (
      typeof record.alias !== 'string' ||
      typeof record.command !== 'string'
    ) {
      continue;
    }
    const alias: string = record.alias.trim();
    const command: string = record.command.trim().toLowerCase();
    if (
      alias.length === 0 ||
      !isKnownCommand(command) ||
      isReservedAlias(alias)
    ) {
      continue;
    }
    if (
      result.some((existing: IAliasEntry): boolean =>
        sameValue(existing.alias, alias)
      )
    ) {
      continue;
    }
    result.push({ alias, command });
  }
  return result;
}

function loadAliases(filePath: string): IAliasState {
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
      return { aliases: [] };
    }
    const record: Record<string, unknown> = parsed as Record<string, unknown>;
    return {
      aliases: normalizeAliases(record.aliases)
    };
  } catch {
    return { aliases: [] };
  }
}

function saveAliases(filePath: string, state: IAliasState): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(
    filePath,
    `${JSON.stringify({ aliases: state.aliases }, null, 2)}\n`,
    {
      encoding: 'utf-8',
      flag: 'w'
    }
  );
}

class AliasService {
  public static readonly MAX_ALIASES: number = 5;

  private static INSTANCE: AliasService | undefined;

  private readonly filePath: string;
  private state: IAliasState | undefined;

  public constructor(filePath: string = Config.ALIASES_FILE_PATH) {
    this.filePath = filePath;
  }

  public static getInstance(): AliasService {
    const existing: AliasService | undefined = AliasService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: AliasService = new AliasService();
    AliasService.INSTANCE = created;
    return created;
  }

  public list(): IAliasEntry[] {
    return this.getState().aliases.map((entry: IAliasEntry): IAliasEntry => ({
      alias: entry.alias,
      command: entry.command
    }));
  }

  public add(command: string, alias: string): EAliasAddResult {
    const normalizedCommand: string = command.trim().toLowerCase();
    const normalizedAlias: string = alias.trim();
    if (normalizedCommand.length === 0 || normalizedAlias.length === 0) {
      return EAliasAddResult.INVALID;
    }
    if (!isKnownCommand(normalizedCommand)) {
      return EAliasAddResult.UNKNOWN_COMMAND;
    }
    if (isReservedAlias(normalizedAlias)) {
      return EAliasAddResult.RESERVED;
    }
    const state: IAliasState = this.getState();
    if (
      state.aliases.some((existing: IAliasEntry): boolean =>
        sameValue(existing.alias, normalizedAlias)
      )
    ) {
      return EAliasAddResult.DUPLICATE;
    }
    if (state.aliases.length >= AliasService.MAX_ALIASES) {
      return EAliasAddResult.LIMIT_REACHED;
    }
    state.aliases.push({
      alias: normalizedAlias,
      command: normalizedCommand
    });
    saveAliases(this.filePath, state);
    return EAliasAddResult.ADDED;
  }

  public remove(alias: string): boolean {
    const normalized: string = alias.trim();
    if (normalized.length === 0 || isReservedAlias(normalized)) {
      return false;
    }
    const state: IAliasState = this.getState();
    const index: number = state.aliases.findIndex(
      (existing: IAliasEntry): boolean => sameValue(existing.alias, normalized)
    );
    if (index === -1) {
      return false;
    }
    state.aliases.splice(index, 1);
    saveAliases(this.filePath, state);
    return true;
  }

  public resolve(command: string | null): string | null {
    if (command === null) {
      return null;
    }
    const normalized: string = command.trim().toLowerCase();
    if (normalized.length === 0) {
      return null;
    }
    const builtin: string | undefined = BUILTIN_ALIASES[normalized];
    if (builtin !== void 0) {
      return builtin;
    }
    const entry: IAliasEntry | undefined = this.getState().aliases.find(
      (existing: IAliasEntry): boolean => sameValue(existing.alias, normalized)
    );
    return entry?.command ?? null;
  }

  public reload(): void {
    this.state = void 0;
  }

  private getState(): IAliasState {
    if (this.state === void 0) {
      this.state = loadAliases(this.filePath);
    }
    return this.state;
  }
}

export default AliasService;
