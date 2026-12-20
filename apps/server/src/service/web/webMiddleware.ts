import Koa from 'koa';
import { bodyParser } from '@koa/bodyparser';

import mountRouters from '../../router/mountRouters';

export function registerWebMiddleware(
  app: Koa<Koa.DefaultState, Koa.DefaultContext>
): void {
  app.use(bodyParser());
  mountRouters(app);
}
