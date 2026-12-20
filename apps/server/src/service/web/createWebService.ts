import Koa from 'koa';

import { registerWebMiddleware } from './webMiddleware';

export function createWebService(): Koa {
  const app: Koa = new Koa();
  registerWebMiddleware(app);
  return app;
}
