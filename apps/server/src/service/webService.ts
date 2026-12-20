import Koa from 'koa';

import { createWebService } from './web/createWebService';

const webService: Koa = createWebService();

export default webService;
