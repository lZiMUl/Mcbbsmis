import { EMinecraftColor } from '../enums/EMinecraftColor';
import { minecraftColor } from './minecraftColor';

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

export function isCommandUsageMessage(key: string): boolean {
  return USAGE_MESSAGE_KEYS.has(key);
}

export function colorizeCommandMessage(key: string, message: string): string {
  let color: EMinecraftColor =
    SUBCOMMAND_MESSAGE_COLORS.get(key) ?? EMinecraftColor.AQUA;
  if (USAGE_MESSAGE_KEYS.has(key) || ERROR_MESSAGE_KEYS.has(key)) {
    color = EMinecraftColor.RED;
  }
  return `${minecraftColor(color)}${message}`;
}
