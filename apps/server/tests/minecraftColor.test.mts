import { describe, expect, it } from 'vitest';

import { EMinecraftColor } from '../src/enums/EMinecraftColor';
import { EMinecraftFormat } from '../src/enums/EMinecraftFormat';
import {
  MINECRAFT_COLOR_PLACEHOLDER,
  MINECRAFT_SECTION_SIGN,
  colorizeMinecraftText,
  hasMinecraftColor,
  minecraftColor,
  minecraftFormats,
  minecraftTemplate
} from '../src/utils/minecraftColor';

describe('MINECRAFT_SECTION_SIGN', (): void => {
  it('is the section sign character', (): void => {
    expect(MINECRAFT_SECTION_SIGN).toBe('§');
  });
});

describe('minecraftColor', (): void => {
  it('prefixes a color code with the section sign', (): void => {
    expect(minecraftColor(EMinecraftColor.RED)).toBe('§c');
    expect(minecraftColor(EMinecraftColor.WHITE)).toBe('§f');
    expect(minecraftColor(EMinecraftColor.GREEN)).toBe('§a');
  });
});

describe('minecraftFormats', (): void => {
  it('joins format codes in order', (): void => {
    expect(
      minecraftFormats([EMinecraftFormat.BOLD, EMinecraftFormat.ITALIC])
    ).toBe('§l§o');
  });

  it('returns an empty string when there are no formats', (): void => {
    expect(minecraftFormats([])).toBe('');
  });
});

describe('minecraftTemplate', (): void => {
  it('uses %c as the placeholder constant', (): void => {
    expect(MINECRAFT_COLOR_PLACEHOLDER).toBe('%c');
  });

  it('accepts the placeholder constant inside a template', (): void => {
    expect(
      minecraftTemplate(
        `${MINECRAFT_COLOR_PLACEHOLDER}hello`,
        EMinecraftColor.RED
      )
    ).toBe('§chello');
  });

  it('replaces placeholders in order with colors and embedded values', (): void => {
    expect(
      minecraftTemplate(
        `%cFollow %c[%c${'alice'}%c]%c: §g${'follow'}`,
        EMinecraftColor.BLUE,
        EMinecraftColor.AQUA,
        EMinecraftColor.RED,
        EMinecraftColor.AQUA,
        EMinecraftColor.LIGHT_PURPLE
      )
    ).toBe('§9Follow §b[§calice§b]§d: §gfollow');
  });

  it('supports format codes as placeholder values', (): void => {
    expect(
      minecraftTemplate(
        '%c%chello',
        EMinecraftFormat.BOLD,
        EMinecraftFormat.ITALIC
      )
    ).toBe('§l§ohello');
  });

  it('returns the template unchanged without placeholders or colors', (): void => {
    expect(minecraftTemplate('plain')).toBe('plain');
  });

  it('throws when there are fewer color arguments than placeholders', (): void => {
    expect((): string => minecraftTemplate('%chello')).toThrow();
  });

  it('throws when there are more color arguments than placeholders', (): void => {
    expect((): string =>
      minecraftTemplate('hello', EMinecraftColor.RED)
    ).toThrow();
  });
});

describe('hasMinecraftColor', (): void => {
  it('returns true when a color code is present', (): void => {
    expect(hasMinecraftColor('§9Helper §a...')).toBe(true);
    expect(hasMinecraftColor('plain §ctext')).toBe(true);
  });

  it('returns false when no color code is present', (): void => {
    expect(hasMinecraftColor('hello')).toBe(false);
    expect(hasMinecraftColor('')).toBe(false);
  });

  it('returns false for format-only codes', (): void => {
    expect(hasMinecraftColor('§lHello')).toBe(false);
    expect(hasMinecraftColor('§l§nHello')).toBe(false);
  });

  it('returns false for an unknown code', (): void => {
    expect(hasMinecraftColor('§gHello')).toBe(false);
  });

  it('returns false for a trailing section sign', (): void => {
    expect(hasMinecraftColor('hello§')).toBe(false);
  });
});

describe('colorizeMinecraftText', (): void => {
  it('prefixes plain text with the default color', (): void => {
    expect(colorizeMinecraftText('hello')).toBe('§fhello');
  });

  it('returns an empty string for empty content', (): void => {
    expect(colorizeMinecraftText('')).toBe('');
  });

  it('keeps text that already starts with a color code unchanged', (): void => {
    expect(colorizeMinecraftText('§9Helper §a...')).toBe('§9Helper §a...');
    expect(colorizeMinecraftText('§c红色')).toBe('§c红色');
  });

  it('inserts the default color before a leading format code', (): void => {
    expect(colorizeMinecraftText('§lHello')).toBe('§f§lHello');
  });

  it('keeps leading format codes followed by a color code byte-identical', (): void => {
    expect(colorizeMinecraftText('§l§o§bHello')).toBe('§l§o§bHello');
  });

  it('keeps leading format codes followed by a color code byte-identical with custom style', (): void => {
    expect(
      colorizeMinecraftText('§l§o§bHello', EMinecraftColor.RED, [
        EMinecraftFormat.BOLD
      ])
    ).toBe('§l§o§bHello');
  });

  it('does not insert a redundant default color before a leading reset', (): void => {
    expect(colorizeMinecraftText('§rHello')).toBe('§r§fHello');
  });

  it('re-applies the default color after a reset code', (): void => {
    expect(colorizeMinecraftText('§c红色§r普通')).toBe('§c红色§r§f普通');
  });

  it('preserves unknown codes without changing the color state', (): void => {
    expect(colorizeMinecraftText('§c红色§g普通')).toBe('§c红色§g普通');
    expect(colorizeMinecraftText('§c红色§v普通')).toBe('§c红色§v普通');
    expect(colorizeMinecraftText('§gHello')).toBe('§f§gHello');
  });

  it('applies a custom color and formats to plain text', (): void => {
    expect(
      colorizeMinecraftText('hello', EMinecraftColor.GREEN, [
        EMinecraftFormat.BOLD
      ])
    ).toBe('§a§lhello');
  });

  it('re-applies custom color and formats after a reset', (): void => {
    expect(
      colorizeMinecraftText('§c红色§r普通', EMinecraftColor.GREEN, [
        EMinecraftFormat.BOLD
      ])
    ).toBe('§c红色§r§a§l普通');
  });

  it('preserves a trailing section sign', (): void => {
    expect(colorizeMinecraftText('hello§')).toBe('§fhello§');
  });
});
