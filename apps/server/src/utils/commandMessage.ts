import { EMinecraftColor } from '../enums/EMinecraftColor';
import { minecraftColor, minecraftTemplate } from './minecraftColor';

export const COMMAND_USAGE_SUFFIX_KEY: string = '#78';

const USAGE_MESSAGE_KEYS: ReadonlySet<string> = new Set<string>([
  '#35',
  '#43',
  '#59',
  '#67'
]);

const ERROR_MESSAGE_KEYS: ReadonlySet<string> = new Set<string>([
  '#41',
  '#42',
  '#56',
  '#66'
]);

function colorGroup(
  color: EMinecraftColor,
  ...keys: string[]
): ReadonlyArray<readonly [string, EMinecraftColor]> {
  return keys.map((key: string): readonly [string, EMinecraftColor] => [
    key,
    color
  ]);
}

// One color per subcommand group, so the output of $config, $keyword and $plugin
// is immediately distinguishable. Usage and error messages stay RED (see below).
const SUBCOMMAND_MESSAGE_COLORS: ReadonlyMap<string, EMinecraftColor> = new Map<
  string,
  EMinecraftColor
>([
  // $config danmaku
  ...colorGroup(EMinecraftColor.GOLD, '#44', '#45', '#48', '#49', '#50', '#51'),
  // $config user
  ...colorGroup(EMinecraftColor.AQUA, '#46', '#47', '#52', '#53', '#54', '#55'),
  // $config alias
  ...colorGroup(
    EMinecraftColor.LIGHT_PURPLE,
    '#68',
    '#69',
    '#70',
    '#71',
    '#72',
    '#73',
    '#74',
    '#75',
    '#77'
  ),
  // $keyword add
  ...colorGroup(EMinecraftColor.GREEN, '#62', '#63'),
  // $keyword remove
  ...colorGroup(EMinecraftColor.YELLOW, '#64', '#65'),
  // $keyword list
  ...colorGroup(EMinecraftColor.BLUE, '#60', '#61'),
  // $plugin reload
  ...colorGroup(EMinecraftColor.DARK_GREEN, '#36'),
  // $plugin list
  ...colorGroup(EMinecraftColor.DARK_AQUA, '#37', '#38'),
  // $plugin disabled
  ...colorGroup(EMinecraftColor.DARK_PURPLE, '#39'),
  // $plugin enabled
  ...colorGroup(EMinecraftColor.WHITE, '#40')
]);

// Highlight color for every dynamic value substituted into a message, chosen to
// contrast with the group's base color so prompt text and returned content stay
// visually distinct. Unlisted keys, usage and error messages fall back to YELLOW.
const SUBCOMMAND_CONTENT_COLORS: ReadonlyMap<string, EMinecraftColor> = new Map<
  string,
  EMinecraftColor
>([
  // $config danmaku
  ...colorGroup(EMinecraftColor.AQUA, '#44', '#45', '#48', '#49', '#50', '#51'),
  // $config user
  ...colorGroup(
    EMinecraftColor.YELLOW,
    '#46',
    '#47',
    '#52',
    '#53',
    '#54',
    '#55'
  ),
  // $config alias
  ...colorGroup(
    EMinecraftColor.AQUA,
    '#68',
    '#69',
    '#70',
    '#71',
    '#72',
    '#73',
    '#74',
    '#75',
    '#77'
  ),
  // $keyword add
  ...colorGroup(EMinecraftColor.YELLOW, '#62', '#63'),
  // $keyword remove
  ...colorGroup(EMinecraftColor.AQUA, '#64', '#65'),
  // $keyword list
  ...colorGroup(EMinecraftColor.WHITE, '#60', '#61'),
  // $plugin reload
  ...colorGroup(EMinecraftColor.AQUA, '#36'),
  // $plugin list
  ...colorGroup(EMinecraftColor.YELLOW, '#37', '#38'),
  // $plugin disabled
  ...colorGroup(EMinecraftColor.AQUA, '#39'),
  // $plugin enabled
  ...colorGroup(EMinecraftColor.YELLOW, '#40')
]);

function resolveBaseColor(key: string): EMinecraftColor {
  if (USAGE_MESSAGE_KEYS.has(key) || ERROR_MESSAGE_KEYS.has(key)) {
    return EMinecraftColor.RED;
  }
  return SUBCOMMAND_MESSAGE_COLORS.get(key) ?? EMinecraftColor.AQUA;
}

function resolveContentColor(key: string): EMinecraftColor {
  return SUBCOMMAND_CONTENT_COLORS.get(key) ?? EMinecraftColor.YELLOW;
}

export function withCommandLabel(label: string, message: string): string {
  const prefix: string = minecraftTemplate(`%c${label} `, EMinecraftColor.BLUE);
  return `${prefix}${message}`;
}

export function isCommandUsageMessage(key: string): boolean {
  return USAGE_MESSAGE_KEYS.has(key);
}

export function colorizeCommandMessage(
  key: string,
  message: string,
  values: ReadonlyArray<string | number> = []
): string {
  const baseColor: EMinecraftColor = resolveBaseColor(key);
  const contentColor: EMinecraftColor = resolveContentColor(key);
  const baseCode: string = minecraftColor(baseColor);
  const contentCode: string = minecraftColor(contentColor);
  let valueIndex: number = 0;

  // A callback replacement scans the original template only, so an inserted
  // value that itself contains "%s" is never substituted again.
  const body: string = message.replace(/%s/g, (placeholder: string): string => {
    if (valueIndex >= values.length) {
      return placeholder;
    }
    const value: string | number = values[valueIndex];
    valueIndex += 1;
    return `${contentCode}${String(value)}${baseCode}`;
  });

  return `${baseCode}${body}`;
}
