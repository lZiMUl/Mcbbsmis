import type { ICommandResult } from '../../interfaces/ICommandResult';

export function parseCommand(message: string, pattern: RegExp): ICommandResult {
  const data: RegExpMatchArray | null = message.match(pattern);
  return {
    identifier: data?.at(1) ?? null,
    command: data?.at(2) ?? null,
    content: data?.at(3) ?? null
  };
}
