import { describe, expect, it } from 'vitest';

import { colorizeCommandMessage } from '../src/utils/commandMessage';

describe('colorizeCommandMessage', (): void => {
  it('highlights config danmaku values', (): void => {
    expect(colorizeCommandMessage('#48', 'Added: %s', ['bad'])).toBe(
      '§6Added: §bbad§6'
    );
  });

  it('highlights every config alias value', (): void => {
    expect(
      colorizeCommandMessage('#70', 'Added alias: %s => %s', ['a', 'c'])
    ).toBe('§dAdded alias: §ba§d => §bc§d');
  });

  it('highlights keyword remove values', (): void => {
    expect(colorizeCommandMessage('#64', 'Removed: %s', ['kw'])).toBe(
      '§eRemoved: §bkw§e'
    );
  });

  it('highlights plugin disabled values', (): void => {
    expect(colorizeCommandMessage('#39', 'disabled:%s', ['demo'])).toBe(
      '§5disabled:§bdemo§5'
    );
  });

  it('colors usage messages red without values', (): void => {
    expect(colorizeCommandMessage('#43', 'usage')).toBe('§cusage');
  });

  it('highlights values of error messages', (): void => {
    expect(colorizeCommandMessage('#42', 'failed:%s', ['boom'])).toBe(
      '§cfailed:§eboom§c'
    );
  });

  it('does not substitute placeholders inside inserted values', (): void => {
    expect(colorizeCommandMessage('#48', 'v:%s', ['%s'])).toBe('§6v:§b%s§6');
  });

  it('leaves placeholders without values untouched', (): void => {
    expect(colorizeCommandMessage('#48', 'v:%s', [])).toBe('§6v:%s');
  });
});
