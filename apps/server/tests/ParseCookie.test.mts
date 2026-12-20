import { describe, expect, it } from 'vitest';

import { ParseCookie } from '../src/tools/ParseCookie';

describe('ParseCookie', (): void => {
  it('should parse cookies separated by semicolons and trim keys', (): void => {
    const cookie: ParseCookie = new ParseCookie(
      'MONITOR_WEB_ID=abc123; bili_ticket=xyz; theme=dark'
    );

    expect(cookie.get('MONITOR_WEB_ID')).toBe('abc123');
    expect(cookie.get('bili_ticket')).toBe('xyz');
    expect(cookie.get('theme')).toBe('dark');
  });

  it('should keep equals signs inside cookie values', (): void => {
    const cookie: ParseCookie = new ParseCookie('token=abc=def=ghi; flag');

    expect(cookie.get('token')).toBe('abc=def=ghi');
    expect(cookie.get('flag')).toBeUndefined();
  });

  it('should return undefined for missing keys and empty values', (): void => {
    const cookie: ParseCookie = new ParseCookie('empty=; key=value');

    expect(cookie.get('empty')).toBe('');
    expect(cookie.get('missing')).toBeUndefined();
    expect(cookie.get('key')).toBe('value');
  });
});
