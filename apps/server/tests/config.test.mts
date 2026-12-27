import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(
  (): {
    prefixes: Array<string>;
    routes: Array<{
      path: string;
      handler: (ctx: Record<string, unknown>) => Promise<void>;
    }>;
    get: ReturnType<typeof vi.fn>;
  } => ({
    prefixes: [],
    routes: [],
    get: vi.fn()
  })
);

vi.mock('@koa/router', () => ({
  default: class MockRouter {
    public constructor(options: { prefix?: string } = {}) {
      mocks.prefixes.push(options.prefix ?? '');
    }

    public get(
      path: string,
      handler: (ctx: Record<string, unknown>) => Promise<void>
    ): this {
      mocks.routes.push({ path, handler });
      return this;
    }
  }
}));

vi.mock('../src/config', () => ({
  default: {
    get: mocks.get
  }
}));

import configRouter from '../src/router/api/config';

describe('router/api/config', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mocks.get.mockReset();
  });

  it('registers GET / under the /config prefix', (): void => {
    expect(configRouter).toBeTruthy();
    expect(mocks.prefixes).toEqual(['/config']);
    expect(mocks.routes).toHaveLength(1);
    expect(mocks.routes[0].path).toBe('/');
  });

  it('returns the current configuration as a JSON string', async (): Promise<void> => {
    const values: Record<string, unknown> = {
      'global.host': '127.0.0.1',
      'global.port': 8080,
      'global.language': 'zh_CN',
      'global.identifier': '!',
      'options.join': true,
      'options.follow': false,
      'options.share': true,
      'options.view': false,
      'options.online': true,
      'options.like': false,
      'options.danmaku': true,
      'options.gift': false,
      'xbox.resourcePack': true,
      'crossPlatform.geyser': true,
      'crossPlatform.floodgate': false,
      'bilibili.roomid': 123456,
      'bilibili.userid': 789,
      'bilibili.username': 'bili-user',
      'xbox.username': 'xbox-user'
    };
    mocks.get.mockImplementation((root: string, key: string): unknown => {
      return values[`${root}.${key}`];
    });
    const ctx: Record<string, unknown> = {};

    await mocks.routes[0].handler(ctx);

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('application/json');
    expect(JSON.parse(ctx.body as string)).toEqual({
      host: '127.0.0.1',
      port: 8080,
      language: 'zh_CN',
      identifier: '!',
      options: {
        join: true,
        follow: false,
        share: true,
        view: false,
        online: true,
        like: false,
        danmaku: true,
        gift: false,
        resourcePack: true,
        geyser: true,
        floodgate: false
      },
      bilibili: {
        roomid: 123456,
        userid: 789,
        username: 'bili-user'
      },
      xbox: {
        username: 'xbox-user'
      }
    });
    expect(mocks.get.mock.calls).toEqual([
      ['global', 'host'],
      ['global', 'port'],
      ['global', 'language'],
      ['global', 'identifier'],
      ['options', 'join'],
      ['options', 'follow'],
      ['options', 'share'],
      ['options', 'view'],
      ['options', 'online'],
      ['options', 'like'],
      ['options', 'danmaku'],
      ['options', 'gift'],
      ['xbox', 'resourcePack'],
      ['crossPlatform', 'geyser'],
      ['crossPlatform', 'floodgate'],
      ['bilibili', 'roomid'],
      ['bilibili', 'userid'],
      ['bilibili', 'username'],
      ['xbox', 'username']
    ]);
  });

  it('propagates configuration lookup errors', async (): Promise<void> => {
    mocks.get.mockImplementationOnce((): never => {
      throw new Error('Missing configuration entry: global.host');
    });
    const ctx: Record<string, unknown> = {};

    await expect(mocks.routes[0].handler(ctx)).rejects.toThrow(
      'Missing configuration entry: global.host'
    );
    expect(ctx).toEqual({
      status: 200,
      type: 'application/json'
    });
  });
});
