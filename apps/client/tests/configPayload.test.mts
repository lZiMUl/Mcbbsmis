import { describe, expect, it } from 'vitest';

import { buildConfigPayload, validateConfig } from '../src/utils/configPayload';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IConfigSavePayload } from '../src/interfaces/IConfigSavePayload';
import type { IConfigValidationResult } from '../src/interfaces/IConfigValidationResult';

function createConfig(overrides: Partial<IConfig> = {}): IConfig {
  return {
    host: '127.0.0.1',
    port: 8080,
    language: 'zh_CN',
    identifier: '$',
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
      geyser: false,
      floodgate: true
    },
    bilibili: {
      roomid: 9329583,
      userid: 0,
      username: 'lZiMUl'
    },
    xbox: {
      username: 'lZiMUl'
    },
    ...overrides
  };
}

describe('buildConfigPayload', (): void => {
  it('should map the nested config into the flat save payload', (): void => {
    const payload: IConfigSavePayload = buildConfigPayload(createConfig());

    expect(payload).toEqual({
      host: '127.0.0.1',
      port: 8080,
      language: 'zh_CN',
      identifier: '$',
      join: true,
      follow: false,
      share: true,
      view: false,
      online: true,
      like: false,
      danmaku: true,
      gift: false,
      roomid: 9329583,
      userid: 0,
      username_bili: 'lZiMUl',
      username_xbox: 'lZiMUl',
      resourcePack: true,
      geyser: false,
      floodgate: true
    });
  });

  it('should map bilibili and xbox usernames to their flat keys', (): void => {
    const config: IConfig = createConfig({
      bilibili: { roomid: 1, userid: 2147483647, username: 'bili-user' },
      xbox: { username: 'xbox-user' }
    });

    const payload: IConfigSavePayload = buildConfigPayload(config);

    expect(payload.roomid).toBe(1);
    expect(payload.userid).toBe(2147483647);
    expect(payload.username_bili).toBe('bili-user');
    expect(payload.username_xbox).toBe('xbox-user');
  });
});

describe('validateConfig', (): void => {
  it('should accept a valid configuration', (): void => {
    const result: IConfigValidationResult = validateConfig(createConfig());

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should accept boundary values for numeric fields', (): void => {
    const minConfig: IConfig = createConfig({
      port: 1,
      bilibili: { roomid: 1, userid: 0, username: 'bili' }
    });
    const maxConfig: IConfig = createConfig({
      port: 65535,
      bilibili: { roomid: 2147483647, userid: 2147483647, username: 'bili' }
    });

    expect(validateConfig(minConfig).valid).toBe(true);
    expect(validateConfig(maxConfig).valid).toBe(true);
  });

  it('should reject out-of-range and non-integer port values', (): void => {
    for (const port of [0, 65536, -1, 80.5, Number.NaN]) {
      const result: IConfigValidationResult = validateConfig(
        createConfig({ port })
      );
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBe(1);
    }
  });

  it('should reject out-of-range and non-integer roomid values', (): void => {
    for (const roomid of [0, 2147483648, -5, 1.5, Number.NaN]) {
      const result: IConfigValidationResult = validateConfig(
        createConfig({
          bilibili: { roomid, userid: 1, username: 'bili' }
        })
      );
      expect(result.valid).toBe(false);
    }
  });

  it('should reject out-of-range and non-integer userid values', (): void => {
    for (const userid of [-1, 2147483648, 2.5, Number.NaN]) {
      const result: IConfigValidationResult = validateConfig(
        createConfig({
          bilibili: { roomid: 1, userid, username: 'bili' }
        })
      );
      expect(result.valid).toBe(false);
    }
  });

  it('should reject empty or whitespace-only strings', (): void => {
    expect(validateConfig(createConfig({ host: '' })).valid).toBe(false);
    expect(validateConfig(createConfig({ host: '   ' })).valid).toBe(false);
    expect(validateConfig(createConfig({ language: '' })).valid).toBe(false);
    expect(validateConfig(createConfig({ language: '  ' })).valid).toBe(false);
    expect(validateConfig(createConfig({ identifier: '' })).valid).toBe(false);
    expect(validateConfig(createConfig({ identifier: ' ' })).valid).toBe(false);
    expect(
      validateConfig(
        createConfig({ bilibili: { roomid: 1, userid: 0, username: '' } })
      ).valid
    ).toBe(false);
    expect(
      validateConfig(
        createConfig({ bilibili: { roomid: 1, userid: 0, username: '  ' } })
      ).valid
    ).toBe(false);
    expect(validateConfig(createConfig({ xbox: { username: '' } })).valid).toBe(
      false
    );
    expect(
      validateConfig(createConfig({ xbox: { username: '   ' } })).valid
    ).toBe(false);
  });

  it('should reject identifiers longer than one character', (): void => {
    const result: IConfigValidationResult = validateConfig(
      createConfig({ identifier: 'ab' })
    );

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBe(1);
  });

  it('should collect every validation error at once', (): void => {
    const result: IConfigValidationResult = validateConfig(
      createConfig({
        host: '',
        port: 0,
        language: '',
        identifier: '',
        bilibili: { roomid: 0, userid: -1, username: '' },
        xbox: { username: '' }
      })
    );

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBe(8);
  });
});
