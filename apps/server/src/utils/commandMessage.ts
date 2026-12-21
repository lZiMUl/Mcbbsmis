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
  '#42',
  '#56',
  '#66'
]);

const SUCCESS_MESSAGE_KEYS: ReadonlySet<string> = new Set<string>([
  '#36',
  '#39',
  '#40',
  '#48',
  '#50',
  '#52',
  '#54',
  '#62',
  '#64',
  '#70',
  '#72'
]);

const WARNING_MESSAGE_KEYS: ReadonlySet<string> = new Set<string>([
  '#37',
  '#41',
  '#44',
  '#46',
  '#49',
  '#51',
  '#53',
  '#55',
  '#60',
  '#63',
  '#65',
  '#68',
  '#71',
  '#73',
  '#74',
  '#75',
  '#77'
]);

export function isCommandUsageMessage(key: string): boolean {
  return USAGE_MESSAGE_KEYS.has(key);
}

export function colorizeCommandMessage(key: string, message: string): string {
  let color: EMinecraftColor = EMinecraftColor.AQUA;
  if (USAGE_MESSAGE_KEYS.has(key) || ERROR_MESSAGE_KEYS.has(key)) {
    color = EMinecraftColor.RED;
  } else if (SUCCESS_MESSAGE_KEYS.has(key)) {
    color = EMinecraftColor.GREEN;
  } else if (WARNING_MESSAGE_KEYS.has(key)) {
    color = EMinecraftColor.GOLD;
  }
  return `${minecraftColor(color)}${message}`;
}
