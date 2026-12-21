import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import type { IPluginState } from '../../interfaces/IPluginState';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadPluginState(stateFilePath: string): IPluginState {
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(stateFilePath, {
        encoding: 'utf-8',
        flag: 'r'
      })
    );
    if (!isRecord(parsed)) {
      return { disabled: [] };
    }
    const disabledValue: unknown = parsed.disabled;
    if (!Array.isArray(disabledValue)) {
      return { disabled: [] };
    }
    const disabledValues: unknown[] = disabledValue;
    const disabled: string[] = [];
    for (const value of disabledValues) {
      if (typeof value !== 'string') {
        continue;
      }
      const name: string = value.trim();
      if (
        name.length > 0 &&
        !disabled.some(
          (existing: string): boolean =>
            existing.toLowerCase() === name.toLowerCase()
        )
      ) {
        disabled.push(name);
      }
    }
    return { disabled };
  } catch {
    return { disabled: [] };
  }
}

export function savePluginState(
  stateFilePath: string,
  state: IPluginState
): void {
  mkdirSync(dirname(stateFilePath), { recursive: true });
  writeFileSync(
    stateFilePath,
    `${JSON.stringify({ disabled: state.disabled }, null, 2)}\n`,
    {
      encoding: 'utf-8',
      flag: 'w'
    }
  );
}
