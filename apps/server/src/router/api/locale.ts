import Router from '@koa/router';
import type { Context } from 'koa';
import Config from '../../config';

const router: Router = new Router({
  prefix: '/locale'
});

router.get('/', async (ctx: Context): Promise<void> => {
  ctx.status = 200;
  ctx.type = 'application/json';
  Config.reload();
  ctx.body = JSON.stringify({
    title: Config.LANGUAGE.translate('#30000'),
    globalSettings: Config.LANGUAGE.translate('#30001'),
    host: Config.LANGUAGE.translate('#30002'),
    port: Config.LANGUAGE.translate('#30003'),
    language: Config.LANGUAGE.translate('#30004'),
    identifier: Config.LANGUAGE.translate('#30005'),
    listenToEvents: Config.LANGUAGE.translate('#30006'),
    join: Config.LANGUAGE.translate('#30007'),
    follow: Config.LANGUAGE.translate('#30008'),
    share: Config.LANGUAGE.translate('#30009'),
    view: Config.LANGUAGE.translate('#30010'),
    online: Config.LANGUAGE.translate('#30011'),
    like: Config.LANGUAGE.translate('#30012'),
    danmaku: Config.LANGUAGE.translate('#30013'),
    gift: Config.LANGUAGE.translate('#30014'),
    bilibiliProfile: Config.LANGUAGE.translate('#30015'),
    'bili-roomid': Config.LANGUAGE.translate('#30016'),
    'bili-userid': Config.LANGUAGE.translate('#30017'),
    'bili-username': Config.LANGUAGE.translate('#30018'),
    'xbox-username': Config.LANGUAGE.translate('#30018'),
    resourcePack: Config.LANGUAGE.translate('#30019'),
    'cross-platform': Config.LANGUAGE.translate('#30020'),
    geyser: Config.LANGUAGE.translate('#30021'),
    floodgate: Config.LANGUAGE.translate('#30022'),
    'save-configuration': Config.LANGUAGE.translate('#30023')
  });
});

export default router;
