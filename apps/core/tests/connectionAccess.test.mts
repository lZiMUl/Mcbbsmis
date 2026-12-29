import { describe, expect, it } from 'vitest';

import { isLocalOrLanAddress } from '../src/service/websocket/connectionAccess';

describe('isLocalOrLanAddress', (): void => {
  it.each([
    '127.0.0.1',
    '127.0.0.2',
    '::1',
    '::ffff:127.0.0.1',
    '10.0.0.1',
    '10.255.255.254',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.0.1',
    '192.168.255.254',
    '169.254.0.1',
    '169.254.255.254',
    'fe80::1',
    'febf::1',
    'fd00::1',
    'fc00::1',
    '::ffff:192.168.1.5',
    '::FFFF:10.0.0.1'
  ])('allows local or LAN address %s', (address: string): void => {
    expect(isLocalOrLanAddress(address)).toBe(true);
  });

  it.each([
    '8.8.8.8',
    '1.1.1.1',
    '192.0.2.1',
    '198.51.100.1',
    '203.0.113.1',
    '172.15.0.1',
    '172.32.0.1',
    '11.0.0.1',
    '128.0.0.1',
    '8.8.4.4',
    '2001:db8::1',
    '::ffff:8.8.8.8',
    'fec0::1',
    'localhost',
    'example.com',
    '127.0.0.1.example.com',
    '',
    'not-an-ip'
  ])('rejects non-local address %s', (address: string): void => {
    expect(isLocalOrLanAddress(address)).toBe(false);
  });

  it('rejects an undefined address', (): void => {
    expect(isLocalOrLanAddress(void 0)).toBe(false);
  });
});
