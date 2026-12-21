import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: vi.fn((key: string): string => `translated:${key}`)
    }
  }
}));

import type { IChatCommandContext } from '../src/interfaces/IChatCommandContext';
import { handleHelpCommand } from '../src/service/minecraft/helpCommandHandler';

describe('handleHelpCommand', (): void => {
  it('sends every command usage line in order', (): void => {
    const context: IChatCommandContext = {
      resourcePack: false,
      sendMessage: vi.fn()
    };

    handleHelpCommand(context);

    expect(context.sendMessage).toHaveBeenNthCalledWith(
      1,
      '§9Helper §atranslated:#57'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      2,
      '§9Helper §atranslated:#58'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      3,
      '§9Helper §atranslated:#43'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      4,
      '§9Helper §atranslated:#59'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      5,
      '§9Helper §atranslated:#35'
    );
    expect(context.sendMessage).toHaveBeenNthCalledWith(
      6,
      '§9Helper §atranslated:#76'
    );
  });
});
