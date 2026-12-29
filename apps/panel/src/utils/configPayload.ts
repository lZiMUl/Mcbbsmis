import type { IConfig } from '../interfaces/IConfig';
import type { IConfigSavePayload } from '../interfaces/IConfigSavePayload';
import type { IConfigValidationResult } from '../interfaces/IConfigValidationResult';

const PORT_MIN: number = 1;
const PORT_MAX: number = 65535;
const ROOMID_MIN: number = 1;
const ROOMID_MAX: number = 2147483647;
const USERID_MIN: number = 0;
const USERID_MAX: number = 2147483647;

function isIntegerInRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isNonEmptyString(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export function buildConfigPayload(config: IConfig): IConfigSavePayload {
  return {
    host: config.host,
    port: config.port,
    language: config.language,
    identifier: config.identifier,
    join: Boolean(config.options.join),
    follow: Boolean(config.options.follow),
    share: Boolean(config.options.share),
    view: Boolean(config.options.view),
    online: Boolean(config.options.online),
    like: Boolean(config.options.like),
    danmaku: Boolean(config.options.danmaku),
    gift: Boolean(config.options.gift),
    roomid: config.bilibili.roomid,
    userid: config.bilibili.userid,
    username_bili: config.bilibili.username,
    username_xbox: config.xbox.username,
    resourcePack: Boolean(config.options.resourcePack),
    geyser: Boolean(config.options.geyser),
    floodgate: Boolean(config.options.floodgate)
  };
}

export function validateConfig(config: IConfig): IConfigValidationResult {
  const errors: string[] = [];

  if (!isNonEmptyString(config.host)) {
    errors.push('Host must be a non-empty string.');
  }

  if (!isIntegerInRange(config.port, PORT_MIN, PORT_MAX)) {
    errors.push(`Port must be an integer between ${PORT_MIN} and ${PORT_MAX}.`);
  }

  if (!isNonEmptyString(config.language)) {
    errors.push('Language must be a non-empty string.');
  }

  if (!isNonEmptyString(config.identifier) || config.identifier.length > 1) {
    errors.push('Identifier must be exactly one non-empty character.');
  }

  if (!isIntegerInRange(config.bilibili.roomid, ROOMID_MIN, ROOMID_MAX)) {
    errors.push(
      `Room ID must be an integer between ${ROOMID_MIN} and ${ROOMID_MAX}.`
    );
  }

  if (!isIntegerInRange(config.bilibili.userid, USERID_MIN, USERID_MAX)) {
    errors.push(
      `User ID must be an integer between ${USERID_MIN} and ${USERID_MAX}.`
    );
  }

  if (!isNonEmptyString(config.bilibili.username)) {
    errors.push('Bilibili username must be a non-empty string.');
  }

  if (!isNonEmptyString(config.xbox.username)) {
    errors.push('Xbox username must be a non-empty string.');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
