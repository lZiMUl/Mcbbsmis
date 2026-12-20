import { describe, expect, it } from 'vitest';

import BaseUtils from '../src/utils/baseUtils';
import IProfileTemplate from '../src/interfaces/IProfileTemplate';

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
});
