import Router from '@koa/router';
import type { Context } from 'koa';
import { ELanguage } from '../../enums/ELanguage';

const router: Router = new Router({
  prefix: '/language'
});

router.get('/', async (ctx: Context): Promise<void> => {
  ctx.status = 200;
  ctx.type = 'application/json';
  ctx.body = JSON.stringify([
    {
      code: ELanguage.EN_US,
      name: 'English'
    },
    {
      code: ELanguage.RU_RU,
      name: 'русский язык'
    },
    {
      code: ELanguage.ZH_CN,
      name: '简体中文'
    },
    {
      code: ELanguage.ZH_TW,
      name: '繁體中文'
    },
    {
      code: ELanguage.JA_JP,
      name: '日本語'
    },
    {
      code: ELanguage.FR_FR,
      name: 'Français'
    },
    {
      code: ELanguage.DE_DE,
      name: 'Deutsch'
    }
  ]);
});

export default router;
