import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ELanguage } from '../src/enums/ELanguage';

interface IConfigurationTemplate {
  host: string;
  port: number;
  language: ELanguage;
  identifier: string;
  join: boolean;
  follow: boolean;
  share: boolean;
  view: boolean;
  online: boolean;
  like: boolean;
  danmaku: boolean;
  gift: boolean;
  roomid: number;
  userid: number;
  username_bili: string;
  username_xbox: string;
  resourcePack: boolean;
  geyser: boolean;
  floodgate: boolean;
}

const mocks = vi.hoisted(
  (): {
    prefixes: Array<string>;
    postPaths: Array<string>;
    handlers: Array<(ctx: Record<string, unknown>) => Promise<void>>;
    writeFileSync: ReturnType<typeof vi.fn>;
    copyFileSync: ReturnType<typeof vi.fn>;
    existsSync: ReturnType<typeof vi.fn>;
    profilePath: string;
    reload: ReturnType<typeof vi.fn>;
    formatConfigurationTemplate: ReturnType<typeof vi.fn>;
    logError: ReturnType<typeof vi.fn>;
    parse: ReturnType<typeof vi.fn>;
  } => ({
    prefixes: [],
    postPaths: [],
    handlers: [],
    writeFileSync: vi.fn(),
    copyFileSync: vi.fn(),
    existsSync: vi.fn(() => true),
    profilePath: '/virtual/config/profile.toml',
    reload: vi.fn(),
    formatConfigurationTemplate: vi.fn(
      (config: unknown): string => `TOML:${JSON.stringify(config)}`
    ),
    logError: vi.fn(),
    parse: vi.fn(() => ({}))
  })
);

vi.mock('@koa/router', () => ({
  default: class MockRouter {
    public constructor(options: { prefix?: string } = {}) {
      mocks.prefixes.push(options.prefix ?? '');
    }

    public post(
      path: string,
      handler: (ctx: Record<string, unknown>) => Promise<void>
    ): this {
      mocks.postPaths.push(path);
      mocks.handlers.push(handler);
      return this;
    }
  }
}));

vi.mock('node:fs', () => ({
  writeFileSync: mocks.writeFileSync,
  copyFileSync: mocks.copyFileSync,
  existsSync: mocks.existsSync,
  readFileSync: vi.fn(() => 'previous')
}));

vi.mock('toml', () => ({
  parse: mocks.parse
}));

vi.mock('../src/config', () => ({
  default: {
    get getProfilePath(): string {
      return mocks.profilePath;
    },
    LANGUAGE: {
      translate: (key: string): string => {
        if (key === '#119') {
          return 'Failed to serialize configuration';
        }
        if (key === '#120') {
          return 'Failed to save configuration';
        }
        return key;
      }
    },
    reload: mocks.reload
  }
}));

vi.mock('../src/utils/base', () => ({
  default: {
    formatConfigurationTemplate: mocks.formatConfigurationTemplate
  }
}));

vi.mock('../src/utils/logger', () => ({
  LOGGER: {
    error: mocks.logError
  }
}));

import saveRouter from '../src/router/api/save';

async function post(body: unknown): Promise<Record<string, unknown>> {
  const ctx: Record<string, unknown> = {
    request: { body }
  };
  await mocks.handlers[0](ctx);
  return ctx;
}

const DEFAULT_CONFIG: IConfigurationTemplate = {
  host: '0.0.0.0',
  port: 5700,
  language: ELanguage.EN_US,
  identifier: '$',
  join: false,
  follow: false,
  share: false,
  view: false,
  online: false,
  like: false,
  danmaku: false,
  gift: false,
  roomid: 9329583,
  userid: 0,
  username_bili: 'lZiMUl',
  username_xbox: 'lZiMUl',
  resourcePack: false,
  geyser: false,
  floodgate: false
};

describe('router/api/save', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    mocks.writeFileSync.mockReset().mockImplementation((): void => void 0);
    mocks.copyFileSync.mockReset().mockImplementation((): void => void 0);
    mocks.existsSync.mockReset().mockReturnValue(true);
    mocks.reload.mockReset();
    mocks.logError.mockReset();
    mocks.parse.mockReset().mockImplementation((): object => ({}));
    mocks.formatConfigurationTemplate
      .mockReset()
      .mockImplementation(
        (config: unknown): string => `TOML:${JSON.stringify(config)}`
      );
  });

  it('registers POST / under the /save prefix', (): void => {
    expect(saveRouter).toBeTruthy();
    expect(mocks.prefixes).toEqual(['/save']);
    expect(mocks.postPaths).toEqual(['/']);
    expect(mocks.handlers).toHaveLength(1);
  });

  it('normalizes a full payload, writes the profile and reloads config', async (): Promise<void> => {
    const expected: IConfigurationTemplate = {
      host: '10.0.0.5',
      port: 8080,
      language: ELanguage.ZH_CN,
      identifier: '!',
      join: true,
      follow: true,
      share: true,
      view: true,
      online: false,
      like: false,
      danmaku: true,
      gift: true,
      roomid: 123456,
      userid: 987654,
      username_bili: 'Alice',
      username_xbox: 'Bob',
      resourcePack: true,
      geyser: true,
      floodgate: true
    };
    const ctx: Record<string, unknown> = await post({
      host: '10.0.0.5',
      port: '8080',
      language: 'zh_CN',
      identifier: '!',
      join: 'on',
      follow: true,
      share: 'on',
      view: true,
      online: 'true',
      like: false,
      danmaku: 'on',
      gift: true,
      roomid: '123456',
      userid: '987654',
      username_bili: 'Alice',
      username_xbox: 'Bob',
      resourcePack: 'on',
      geyser: true,
      floodgate: 'on'
    });

    expect(ctx.status).toBe(200);
    expect(ctx.type).toBe('text/html');
    expect(ctx.body).toBe(
      '<script>window.location.replace(window.location.origin)</script>'
    );
    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith(expected);
    expect(mocks.copyFileSync).toHaveBeenCalledWith(
      mocks.profilePath,
      expect.stringMatching(/\.bak$/)
    );
    expect(mocks.writeFileSync).toHaveBeenCalledWith(
      mocks.profilePath,
      `TOML:${JSON.stringify(expected)}`,
      { encoding: 'utf-8' }
    );
    expect(mocks.reload).toHaveBeenCalledTimes(1);
    expect(mocks.writeFileSync.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.reload.mock.invocationCallOrder[0]
    );
    expect(mocks.logError).not.toHaveBeenCalled();
  });

  it('uses default values when fields are omitted', async (): Promise<void> => {
    const ctx: Record<string, unknown> = await post({});

    expect(ctx.status).toBe(200);
    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith(
      DEFAULT_CONFIG
    );
    expect(mocks.writeFileSync).toHaveBeenCalledWith(
      mocks.profilePath,
      `TOML:${JSON.stringify(DEFAULT_CONFIG)}`,
      { encoding: 'utf-8' }
    );
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });

  it('falls back to defaults for empty or non-string text fields', async (): Promise<void> => {
    await post({
      host: '',
      language: '',
      identifier: '',
      username_bili: '',
      username_xbox: '',
      port: '',
      roomid: '',
      userid: ''
    });
    await post({
      host: 123,
      identifier: null,
      username_bili: false,
      username_xbox: { name: 'not-a-string' }
    });

    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledTimes(2);
    expect(mocks.formatConfigurationTemplate.mock.calls[0][0]).toEqual(
      DEFAULT_CONFIG
    );
    expect(mocks.formatConfigurationTemplate.mock.calls[1][0]).toEqual(
      DEFAULT_CONFIG
    );
    expect(mocks.writeFileSync).toHaveBeenCalledTimes(2);
    expect(mocks.reload).toHaveBeenCalledTimes(2);
  });

  it('accepts only "on" or boolean true for boolean fields', async (): Promise<void> => {
    const ctx: Record<string, unknown> = await post({
      join: 'on',
      follow: true,
      share: 'true',
      view: 'ON',
      online: false,
      like: 1,
      danmaku: 'on',
      gift: true,
      resourcePack: 'on',
      geyser: false,
      floodgate: true
    });

    expect(ctx.status).toBe(200);
    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith({
      ...DEFAULT_CONFIG,
      join: true,
      follow: true,
      share: false,
      view: false,
      online: false,
      like: false,
      danmaku: true,
      gift: true,
      resourcePack: true,
      geyser: false,
      floodgate: true
    });
  });

  it.each([
    {
      label: 'minimum numeric boundaries',
      port: 1,
      roomid: 1,
      userid: 0
    },
    {
      label: 'maximum numeric boundaries',
      port: 65535,
      roomid: 2147483647,
      userid: 2147483647
    },
    {
      label: 'numeric strings',
      port: '8080',
      roomid: '42',
      userid: '789'
    }
  ])(
    'accepts valid numeric values: $label',
    async ({
      port,
      roomid,
      userid
    }: {
      label: string;
      port: unknown;
      roomid: unknown;
      userid: unknown;
    }): Promise<void> => {
      const ctx: Record<string, unknown> = await post({
        port,
        roomid,
        userid
      });

      expect(ctx.status).toBe(200);
      expect(mocks.formatConfigurationTemplate).toHaveBeenCalledWith({
        ...DEFAULT_CONFIG,
        port: Number(port),
        roomid: Number(roomid),
        userid: Number(userid)
      });
      expect(mocks.writeFileSync).toHaveBeenCalledTimes(1);
      expect(mocks.reload).toHaveBeenCalledTimes(1);
    }
  );

  it.each([
    ['port 0', { port: 0 }],
    ['port above maximum', { port: 65536 }],
    ['port non-integer', { port: 3.5 }],
    ['port non-numeric', { port: 'abc' }],
    ['port whitespace', { port: ' ' }],
    ['port null', { port: null }],
    ['port infinity', { port: Infinity }],
    ['roomid 0', { roomid: 0 }],
    ['roomid negative', { roomid: -1 }],
    ['roomid above maximum', { roomid: 2147483648 }],
    ['roomid non-integer', { roomid: 1.5 }],
    ['roomid non-numeric', { roomid: 'xyz' }],
    ['roomid null', { roomid: null }],
    ['userid negative', { userid: -1 }],
    ['userid above maximum', { userid: 2147483648 }],
    ['userid non-integer', { userid: 1.5 }],
    ['userid non-numeric', { userid: 'abc' }],
    ['userid null', { userid: null }],
    ['invalid language', { language: 'xx_XX' }],
    ['wrong-case language', { language: 'EN_US' }],
    ['non-string language', { language: 123 }],
    ['boolean language', { language: true }],
    ['null language', { language: null }],
    ['array language', { language: ['en_US'] }],
    ['null payload', null],
    ['undefined payload', void 0],
    ['string payload', 'nope'],
    ['number payload', 42],
    ['array payload', []]
  ])(
    'rejects invalid payload: %s',
    async (_label: string, body: unknown): Promise<void> => {
      const ctx: Record<string, unknown> = await post(body);

      expect(ctx.status).toBe(400);
      expect(ctx.type).toBe('application/json');
      expect(JSON.parse(ctx.body as string)).toEqual({
        error: 'Invalid configuration payload.'
      });
      expect(mocks.formatConfigurationTemplate).not.toHaveBeenCalled();
      expect(mocks.writeFileSync).not.toHaveBeenCalled();
      expect(mocks.reload).not.toHaveBeenCalled();
      expect(mocks.logError).not.toHaveBeenCalled();
    }
  );

  it('returns 500 and logs when writing the configuration fails', async (): Promise<void> => {
    const error: Error = new Error('disk full');
    mocks.writeFileSync.mockImplementationOnce((): never => {
      throw error;
    });

    const ctx: Record<string, unknown> = await post({});

    expect(ctx.status).toBe(500);
    expect(ctx.type).toBe('application/json');
    expect(JSON.parse(ctx.body as string)).toEqual({
      error: 'Failed to save configuration.'
    });
    expect(mocks.logError).toHaveBeenCalledWith(
      { err: error },
      'Failed to save configuration'
    );
    expect(mocks.formatConfigurationTemplate).toHaveBeenCalledTimes(1);
    expect(mocks.reload).not.toHaveBeenCalled();
  });
});
