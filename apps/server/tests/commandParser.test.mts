import { describe, expect, it } from 'vitest';

import type { ICommandResult } from '../src/interfaces/ICommandResult';
import { parseCommand } from '../src/service/minecraft/commandParser';

describe('parseCommand', (): void => {
  const pattern: RegExp = /^(.)(\S+)(?:\s(.*))?$/im;

  it('extracts identifier, command and content', (): void => {
    const result: ICommandResult = parseCommand('!send hello world', pattern);

    expect(result).toEqual({
      identifier: '!',
      command: 'send',
      content: 'hello world'
    });
  });

  it('returns null content when no arguments are provided', (): void => {
    const result: ICommandResult = parseCommand('#help', pattern);

    expect(result).toEqual({
      identifier: '#',
      command: 'help',
      content: null
    });
  });

  it('returns all nulls when the message does not match', (): void => {
    const result: ICommandResult = parseCommand('', pattern);

    expect(result).toEqual({
      identifier: null,
      command: null,
      content: null
    });
  });
});
