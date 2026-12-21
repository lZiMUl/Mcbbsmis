import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import Config from '../config';
import type { IKeywordMatcher } from '../interfaces/IKeywordMatcher';
import type { IKeywordState } from '../interfaces/IKeywordState';
import type { IKeywordTrigger } from '../interfaces/IKeywordTrigger';

function sameValue(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

function normalizeTriggers(values: unknown): IKeywordTrigger[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const result: IKeywordTrigger[] = [];
  for (const value of values) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      continue;
    }
    const record: Record<string, unknown> = value as Record<string, unknown>;
    if (
      typeof record.keyword !== 'string' ||
      typeof record.action !== 'string'
    ) {
      continue;
    }
    const keyword: string = record.keyword.trim();
    const action: string = record.action.trim();
    if (keyword.length === 0 || action.length === 0) {
      continue;
    }
    if (
      result.some((existing: IKeywordTrigger): boolean =>
        sameValue(existing.keyword, keyword)
      )
    ) {
      continue;
    }
    result.push({ keyword, action });
  }
  return result;
}

function loadKeywords(filePath: string): IKeywordState {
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
      return { keywords: [] };
    }
    const record: Record<string, unknown> = parsed as Record<string, unknown>;
    return {
      keywords: normalizeTriggers(record.keywords)
    };
  } catch {
    return { keywords: [] };
  }
}

function saveKeywords(filePath: string, state: IKeywordState): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(
    filePath,
    `${JSON.stringify({ keywords: state.keywords }, null, 2)}\n`,
    {
      encoding: 'utf-8',
      flag: 'w'
    }
  );
}

class KeywordService implements IKeywordMatcher {
  private static INSTANCE: KeywordService | undefined;

  private readonly filePath: string;
  private state: IKeywordState | undefined;

  public constructor(filePath: string = Config.KEYWORDS_FILE_PATH) {
    this.filePath = filePath;
  }

  public static getInstance(): KeywordService {
    const existing: KeywordService | undefined = KeywordService.INSTANCE;
    if (existing !== void 0) {
      return existing;
    }
    const created: KeywordService = new KeywordService();
    KeywordService.INSTANCE = created;
    return created;
  }

  public list(): IKeywordTrigger[] {
    return this.getState().keywords.map(
      (trigger: IKeywordTrigger): IKeywordTrigger => ({
        keyword: trigger.keyword,
        action: trigger.action
      })
    );
  }

  public add(keyword: string, action: string): boolean {
    const normalizedKeyword: string = keyword.trim();
    const normalizedAction: string = action.trim();
    if (normalizedKeyword.length === 0 || normalizedAction.length === 0) {
      return false;
    }
    const state: IKeywordState = this.getState();
    if (
      state.keywords.some((existing: IKeywordTrigger): boolean =>
        sameValue(existing.keyword, normalizedKeyword)
      )
    ) {
      return false;
    }
    state.keywords.push({
      keyword: normalizedKeyword,
      action: normalizedAction
    });
    saveKeywords(this.filePath, state);
    return true;
  }

  public remove(keyword: string): boolean {
    const normalized: string = keyword.trim();
    if (normalized.length === 0) {
      return false;
    }
    const state: IKeywordState = this.getState();
    const index: number = state.keywords.findIndex(
      (existing: IKeywordTrigger): boolean =>
        sameValue(existing.keyword, normalized)
    );
    if (index === -1) {
      return false;
    }
    state.keywords.splice(index, 1);
    saveKeywords(this.filePath, state);
    return true;
  }

  public match(content: string): IKeywordTrigger[] {
    const normalized: string = content.toLowerCase();
    return this.getState()
      .keywords.filter((trigger: IKeywordTrigger): boolean =>
        normalized.includes(trigger.keyword.toLowerCase())
      )
      .map((trigger: IKeywordTrigger): IKeywordTrigger => ({
        keyword: trigger.keyword,
        action: trigger.action
      }));
  }

  public reload(): void {
    this.state = void 0;
  }

  private getState(): IKeywordState {
    if (this.state === void 0) {
      this.state = loadKeywords(this.filePath);
    }
    return this.state;
  }
}

export default KeywordService;
