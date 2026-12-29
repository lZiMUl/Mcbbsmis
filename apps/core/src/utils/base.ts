import type { IConfigurationTemplate } from '../interfaces/IConfigurationTemplate';
import { LOGGER } from './logger';
import type { IProfile } from '../interfaces/IProfile';
import type { IProfileTemplate } from '../interfaces/IProfileTemplate';
import type { TLogSeparator } from '../types/TLogSeparator';
import { writeFileSync } from 'node:fs';

function escapeTomlString(value: string): string {
  let escaped: string = '';
  for (let i: number = 0; i < value.length; i++) {
    const char: string = value[i];
    const code: number = value.charCodeAt(i);
    switch (char) {
      case '\\':
        escaped += '\\\\';
        break;
      case '"':
        escaped += '\\"';
        break;
      case '\n':
        escaped += '\\n';
        break;
      case '\r':
        escaped += '\\r';
        break;
      case '\t':
        escaped += '\\t';
        break;
      case '\b':
        escaped += '\\b';
        break;
      case '\f':
        escaped += '\\f';
        break;
      default:
        if (code < 0x20 || code === 0x7f) {
          escaped += `\\u${code.toString(16).padStart(4, '0')}`;
        } else {
          escaped += char;
        }
        break;
    }
  }
  return escaped;
}

class BaseUtils {
  public static debounce<T>(
    cb: (data: T) => void,
    delay: number
  ): (data?: T) => void {
    let time: NodeJS.Timeout;
    return function (data?: T): void {
      clearTimeout(time);
      time = setTimeout((): void => cb(data as T), delay * 1000);
    };
  }

  public static formatProfileTemplate({
    lastUsed,
    profiles
  }: IProfileTemplate): string {
    return JSON.stringify(
      {
        lastUsed,
        profiles: [
          ...profiles.map((data: IProfile): IProfile => {
            return {
              ...data,
              createTime: data.createTime ?? new Date().getTime()
            };
          })
        ]
      },
      null,
      2
    );
  }

  public static formatConfigurationTemplate({
    host,
    port,
    language,
    identifier,
    join,
    follow,
    share,
    view,
    online,
    like,
    danmaku,
    gift,
    roomid,
    userid,
    username_bili,
    username_xbox,
    resourcePack,
    geyser,
    floodgate
  }: IConfigurationTemplate): string {
    return `# ==============================
# Mcbbsmis Configs File
# Author Info:
# GitHub: Mcbbsmis
# Npm: Mcbbsmis
# BiliBili: lZiMUl
# ==============================

# ==============================
# Global Settings
# ==============================
[global]
# Host address to listen on. Default '127.0.0.1' (loopback only); use '0.0.0.0' to bind all network interfaces.
host = "${escapeTomlString(host)}"

# Port to listen on.
port = ${port}

# Program language. Options:
# en_US (default) - English
# ru_RU          - Russian
# zh_CN          - Simplified Chinese
# zh_TW          - Traditional Chinese (Taiwan)
language = "${escapeTomlString(language)}"

# Command identifier used for in-game commands.
identifier = "${escapeTomlString(identifier)}"

# ==============================
# Options - Listen To Events
# ==============================
[options]
# Show welcome message on startup
join = ${join}

# Listen to share/interaction events
follow = ${follow}

# Listen to share room events
share = ${share}

# Show viewer count
view = ${view}

# Show online count
online = ${online}

# Listen to like events
like = ${like}

# Listen to chat messages (danmaku)
danmaku = ${danmaku}

# Listen to gift events
gift = ${gift}

# ==============================
# BiliBili Settings
# ==============================
[bilibili] 
# Live room ID
roomid = ${roomid}

# BiliBili user ID
userid = ${userid}

# BiliBili username
username = "${escapeTomlString(username_bili)}" 

# ==============================
# Client Settings
# ==============================
[xbox]
# Game client username (used to identify commands)
username = "${escapeTomlString(username_xbox)}"

# Game client resource pack support
resourcePack = ${resourcePack}

# ==============================
# cross-platform Settings
# ==============================
[crossPlatform]
# Geyser support
geyser = ${geyser}

# Floodgate support
floodgate = ${floodgate}
`;
  }

  public static createLogSeparator(max: number): TLogSeparator {
    return function (title: string, i?: number): void {
      LOGGER.info(
        `\n──────────────  ${title} ${i ? `[${i}/${max}] ` : ''} ──────────────\n`
      );
    };
  }

  public static saveFile(path: string, data: string): void {
    writeFileSync(path, data, {
      encoding: 'utf-8',
      flag: 'w'
    });
  }

  public static exitWithMessage(
    message?: string,
    delay: number = 1,
    exitCode: number = 0
  ): void {
    if (message) {
      LOGGER.warn(message);
    }
    LOGGER.flush();
    setTimeout((): never => process.exit(exitCode), delay * 1000);
  }
}

export default BaseUtils;
