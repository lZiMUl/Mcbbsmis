import Router from '@koa/router';
import type { Context } from 'koa';
import Config from '../../config';
import { ELanguage } from '../../enums/ELanguage';

const router: Router = new Router({
  prefix: '/locale'
});

function resolveRequestedLanguage(value: unknown): ELanguage | null {
  if (typeof value !== 'string') {
    return null;
  }
  const languages: string[] = Object.values(ELanguage);
  return languages.includes(value) ? (value as ELanguage) : null;
}

router.get('/', async (ctx: Context): Promise<void> => {
  ctx.status = 200;
  ctx.type = 'application/json';
  Config.reload();
  const query: Record<string, unknown> | undefined = ctx.query as unknown as
    Record<string, unknown> | undefined;
  const requestedLanguage: ELanguage | null = resolveRequestedLanguage(
    query?.language
  );
  let translate: (key: string) => string;
  if (requestedLanguage !== null) {
    const language: ELanguage = requestedLanguage;
    translate = (key: string): string =>
      Config.LANGUAGE.translateIn(language, key);
  } else {
    translate = (key: string): string => Config.LANGUAGE.translate(key);
  }
  ctx.body = JSON.stringify({
    title: translate('#30000'),
    globalSettings: translate('#30001'),
    host: translate('#30002'),
    port: translate('#30003'),
    language: translate('#30004'),
    identifier: translate('#30005'),
    listenToEvents: translate('#30006'),
    join: translate('#30007'),
    follow: translate('#30008'),
    share: translate('#30009'),
    view: translate('#30010'),
    online: translate('#30011'),
    like: translate('#30012'),
    danmaku: translate('#30013'),
    gift: translate('#30014'),
    bilibiliProfile: translate('#30015'),
    'bili-roomid': translate('#30016'),
    'bili-userid': translate('#30017'),
    'bili-username': translate('#30018'),
    'xbox-username': translate('#30024'),
    resourcePack: translate('#30019'),
    'cross-platform': translate('#30020'),
    geyser: translate('#30021'),
    floodgate: translate('#30022'),
    'save-configuration': translate('#30023'),
    '#100': translate('#100'),
    '#101': translate('#101'),
    '#102': translate('#102'),
    '#103': translate('#103'),
    '#104': translate('#104'),
    '#105': translate('#105'),
    '#106': translate('#106')
  });
});

export default router;
