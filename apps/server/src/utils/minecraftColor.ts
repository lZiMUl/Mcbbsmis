import { EMinecraftColor } from '../enums/EMinecraftColor';
import { EMinecraftFormat } from '../enums/EMinecraftFormat';

export const MINECRAFT_SECTION_SIGN: string = '§';

export const MINECRAFT_COLOR_PLACEHOLDER: string = '%c';

const COLOR_CODES: ReadonlySet<string> = new Set<string>(
  Object.values(EMinecraftColor).map((code: string): string =>
    code.slice(MINECRAFT_SECTION_SIGN.length)
  )
);

function isColorCode(code: string): boolean {
  return COLOR_CODES.has(code.toLowerCase());
}

function isResetCode(code: string): boolean {
  return (
    code.toLowerCase() ===
    EMinecraftFormat.RESET.slice(MINECRAFT_SECTION_SIGN.length)
  );
}

export function minecraftColor(color: EMinecraftColor): string {
  return color;
}

export function minecraftFormats(
  formats: ReadonlyArray<EMinecraftFormat>
): string {
  return formats.join('');
}

export function minecraftTemplate(
  template: string,
  ...colors: ReadonlyArray<EMinecraftColor | EMinecraftFormat>
): string {
  const parts: Array<string> = template.split(MINECRAFT_COLOR_PLACEHOLDER);
  const placeholderCount: number = parts.length - 1;

  if (placeholderCount !== colors.length) {
    throw new Error(
      `Minecraft template expects ${placeholderCount} color arguments, received ${colors.length}`
    );
  }

  let result: string = parts[0];
  for (let index: number = 0; index < colors.length; index += 1) {
    result += `${colors[index]}${parts[index + 1]}`;
  }
  return result;
}

export function hasMinecraftColor(content: string): boolean {
  for (let index: number = 0; index < content.length - 1; index += 1) {
    if (
      content.charAt(index) === MINECRAFT_SECTION_SIGN &&
      isColorCode(content.charAt(index + 1))
    ) {
      return true;
    }
  }
  return false;
}

export function colorizeMinecraftText(
  content: string,
  color: EMinecraftColor = EMinecraftColor.WHITE,
  formats: ReadonlyArray<EMinecraftFormat> = []
): string {
  if (content.length === 0) {
    return content;
  }

  const defaultStyle: string = `${minecraftColor(color)}${minecraftFormats(
    formats
  )}`;
  const result: Array<string> = [];
  let hasColor: boolean = false;
  let index: number = 0;

  let leadingEnd: number = 0;
  let leadingHasColor: boolean = false;
  let leadingHasReset: boolean = false;

  while (
    leadingEnd + 1 < content.length &&
    content.charAt(leadingEnd) === MINECRAFT_SECTION_SIGN
  ) {
    const code: string = content.charAt(leadingEnd + 1);
    if (isColorCode(code)) {
      leadingHasColor = true;
    } else if (isResetCode(code)) {
      leadingHasReset = true;
    }
    leadingEnd += 2;
  }

  if (leadingEnd > 0 && !leadingHasColor && !leadingHasReset) {
    result.push(defaultStyle);
    hasColor = true;
  }

  while (index < content.length) {
    const character: string = content.charAt(index);

    if (character === MINECRAFT_SECTION_SIGN && index + 1 < content.length) {
      const code: string = content.charAt(index + 1);
      result.push(`${MINECRAFT_SECTION_SIGN}${code}`);

      if (isColorCode(code)) {
        hasColor = true;
      } else if (isResetCode(code)) {
        hasColor = false;
      }

      index += 2;
      continue;
    }

    if (!hasColor) {
      result.push(defaultStyle);
      hasColor = true;
    }

    result.push(character);
    index += 1;
  }

  return result.join('');
}
