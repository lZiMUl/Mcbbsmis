import Router from '@koa/router';
import type { Context } from 'koa';

import { writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { parse } from 'toml';
import Config from '../../config';
import BaseUtils from '../../utils/base';
import type { IConfigurationTemplate } from '../../interfaces/IConfigurationTemplate';
import { ELanguage } from '../../enums/ELanguage';
import type { TConfigBody } from '../../types/TConfigBody';
import { LOGGER } from '../../utils/logger';

const router: Router = new Router({
  prefix: '/save'
});

function readBoolean(body: TConfigBody, key: string): boolean {
  return body[key] === 'on' || body[key] === true;
}

function readString(body: TConfigBody, key: string, fallback: string): string {
  const value: unknown = body[key];
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function readInteger(
  body: TConfigBody,
  key: string,
  fallback: number,
  min: number,
  max: number
): number | null {
  const raw: unknown = body[key];
  if (raw === void 0 || raw === '') {
    return fallback;
  }
  if (raw === null) {
    return null;
  }
  const value: number = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    return null;
  }
  return value;
}

function readLanguage(body: TConfigBody): ELanguage | null {
  const raw: unknown = body.language;
  if (raw === void 0 || raw === '') {
    return ELanguage.EN_US;
  }
  if (
    typeof raw !== 'string' ||
    !Object.values(ELanguage).includes(raw as ELanguage)
  ) {
    return null;
  }
  return raw as ELanguage;
}

function normalizeConfig(body: unknown): IConfigurationTemplate | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }

  const data: TConfigBody = body as TConfigBody;
  const port: number | null = readInteger(data, 'port', 5700, 1, 65535);
  const roomid: number | null = readInteger(
    data,
    'roomid',
    9329583,
    1,
    2147483647
  );
  const userid: number | null = readInteger(data, 'userid', 0, 0, 2147483647);
  const language: ELanguage | null = readLanguage(data);

  if (
    port === null ||
    roomid === null ||
    userid === null ||
    language === null
  ) {
    return null;
  }

  return {
    host: readString(data, 'host', '127.0.0.1'),
    port,
    language,
    identifier: readString(data, 'identifier', '$'),
    join: readBoolean(data, 'join'),
    follow: readBoolean(data, 'follow'),
    share: readBoolean(data, 'share'),
    view: readBoolean(data, 'view'),
    online: readBoolean(data, 'online'),
    like: readBoolean(data, 'like'),
    danmaku: readBoolean(data, 'danmaku'),
    gift: readBoolean(data, 'gift'),
    roomid,
    userid,
    username_bili: readString(data, 'username_bili', 'lZiMUl'),
    username_xbox: readString(data, 'username_xbox', 'lZiMUl'),
    resourcePack: readBoolean(data, 'resourcePack'),
    geyser: readBoolean(data, 'geyser'),
    floodgate: readBoolean(data, 'floodgate')
  };
}

function backupProfile(profilePath: string): void {
  if (!existsSync(profilePath)) {
    return;
  }
  const timestamp: string = new Date().toISOString().replace(/[:.]/g, '-');
  copyFileSync(profilePath, `${profilePath}.${timestamp}.bak`);
}

router.post('/', async (ctx: Context): Promise<void> => {
  const configuration: IConfigurationTemplate | null = normalizeConfig(
    ctx.request.body
  );

  if (configuration === null) {
    ctx.status = 400;
    ctx.type = 'application/json';
    ctx.body = JSON.stringify({
      error: 'Invalid configuration payload.'
    });
    return;
  }

  const profilePath: string = Config.getProfilePath;
  let validated: string;
  try {
    validated = BaseUtils.formatConfigurationTemplate(configuration);
    parse(validated);
  } catch (error: unknown) {
    LOGGER.error({ err: error }, Config.LANGUAGE.translate('119'));
    ctx.status = 400;
    ctx.type = 'application/json';
    ctx.body = JSON.stringify({
      error: 'Invalid configuration payload.'
    });
    return;
  }

  try {
    backupProfile(profilePath);
    writeFileSync(profilePath, validated, { encoding: 'utf-8' });
  } catch (error: unknown) {
    LOGGER.error({ err: error }, Config.LANGUAGE.translate('120'));
    ctx.status = 500;
    ctx.type = 'application/json';
    ctx.body = JSON.stringify({
      error: 'Failed to save configuration.'
    });
    return;
  }

  Config.reload();
  ctx.status = 200;
  ctx.type = 'text/html';
  ctx.body = '<script>window.location.replace(window.location.origin)</script>';
});

export default router;
