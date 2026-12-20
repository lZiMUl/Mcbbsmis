import Koa from 'koa';
import { bodyParser } from '@koa/bodyparser';

import mountRouters from '../router/mountRouters';

const webService: Koa = new Koa();

webService.use(bodyParser());

mountRouters(webService);

export default webService;
