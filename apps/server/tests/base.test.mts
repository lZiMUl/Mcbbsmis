import { describe, expect, it } from 'vitest';
import { parse } from 'toml';

import BaseUtils from '../src/utils/base';
import IProfileTemplate from '../src/interfaces/IProfileTemplate';
import type { IConfigurationTemplate } from '../src/interfaces/IConfigurationTemplate';
import { ELanguage } from '../src/enums/ELanguage';

describe('BaseUtils', (): void => {
  it('should preserve existing createTime values when formatting profiles', (): void => {
    const template: IProfileTemplate = {
      lastUsed: 'profile-a',
      profiles: [
        { name: 'A', uuid: 'profile-a', createTime: 1700000000000 },
        { name: 'B', uuid: 'profile-b', createTime: 1700000000001 }
      ]
    };

    const formatted: string = BaseUtils.formatProfileTemplate(template);
    const parsed: IProfileTemplate = JSON.parse(formatted) as IProfileTemplate;

    expect(parsed.lastUsed).toBe('profile-a');
    expect(
      parsed.profiles.map((profile): number => profile.createTime)
    ).toEqual([1700000000000, 1700000000001]);
  });

  it('should render the bilibili userid in the configuration template', (): void => {
    const template: IConfigurationTemplate = {
      host: '0.0.0.0',
      port: 5700,
      language: ELanguage.EN_US,
      identifier: '$',
      join: false,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: true,
      danmaku: true,
      gift: true,
      roomid: 9329583,
      userid: 4242,
      username_bili: 'lZiMUl',
      username_xbox: 'lZiMUl',
      resourcePack: false,
      geyser: false,
      floodgate: false
    };

    const formatted: string = BaseUtils.formatConfigurationTemplate(template);
    const bilibiliSection: string = formatted
      .split('[bilibili]')[1]
      .split('[xbox]')[0];

    expect(bilibiliSection).toContain('roomid = 9329583');
    expect(bilibiliSection).toContain('userid = 4242');
    expect(bilibiliSection).toContain('username = "lZiMUl"');
  });

  it('escapes quotes, backslashes, newlines, control characters and preserves unicode in TOML strings', (): void => {
    const tricky = {
      host: '127.0.0.1',
      port: 5700,
      language: ELanguage.EN_US,
      identifier: '"\\\n\t\u0001',
      join: true,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: true,
      danmaku: true,
      gift: true,
      roomid: 9329583,
      userid: 42,
      username_bili: 'a"b\\c\nnext\r\t\u0007\u007f 中文 😀',
      username_xbox: 'xbox"\\\n\u0000',
      resourcePack: false,
      geyser: false,
      floodgate: false
    };

    const formatted: string = BaseUtils.formatConfigurationTemplate(tricky);
    const parsed: Record<string, Record<string, unknown>> = parse(formatted) as Record<string, Record<string, unknown>>;

    expect(parsed.global.host).toBe(tricky.host);
    expect(parsed.global.identifier).toBe(tricky.identifier);
    expect(parsed.bilibili.username).toBe(tricky.username_bili);
    expect(parsed.xbox.username).toBe(tricky.username_xbox);
    expect(parsed.global).not.toHaveProperty('injected');
    expect(formatted).not.toContain('\u0000');
  });
});
