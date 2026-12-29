const IPV4_PATTERN: RegExp = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV4_MAPPED_PREFIX: string = '::ffff:';
const IPV4_MAPPED_PATTERN: RegExp = /^::ffff:\d{1,3}(\.\d{1,3}){3}$/i;
const IPV6_LOOPBACK: string = '::1';
const IPV6_LINK_LOCAL_PATTERN: RegExp = /^fe[89ab][0-9a-f]:/;
const IPV6_ULA_PATTERN: RegExp = /^f[cd][0-9a-f]{2}:/;

function normalizeAddress(address: string): string {
  const lower: string = address.toLowerCase();
  if (IPV4_MAPPED_PATTERN.test(lower)) {
    return lower.slice(IPV4_MAPPED_PREFIX.length);
  }
  return lower;
}

function parseIpv4Octets(address: string): Array<number> | undefined {
  const match: RegExpExecArray | null = IPV4_PATTERN.exec(address);
  if (!match) {
    return void 0;
  }
  const octets: Array<number> = [];
  for (let index: number = 1; index <= 4; index += 1) {
    const octet: number = Number(match[index]);
    if (!Number.isInteger(octet) || octet < 0 || octet > 255) {
      return void 0;
    }
    octets.push(octet);
  }
  return octets;
}

function isLocalOrLanIpv4(octets: Array<number>): boolean {
  const first: number = octets[0];
  const second: number = octets[1];
  if (first === 127 || first === 10) {
    return true;
  }
  if (first === 172 && second >= 16 && second <= 31) {
    return true;
  }
  if (first === 192 && second === 168) {
    return true;
  }
  if (first === 169 && second === 254) {
    return true;
  }
  return false;
}

function isLocalOrLanIpv6(address: string): boolean {
  if (address === IPV6_LOOPBACK) {
    return true;
  }
  if (IPV6_LINK_LOCAL_PATTERN.test(address)) {
    return true;
  }
  if (IPV6_ULA_PATTERN.test(address)) {
    return true;
  }
  return false;
}

export function isLocalOrLanAddress(address: string | undefined): boolean {
  if (address === void 0 || address === '') {
    return false;
  }
  const normalized: string = normalizeAddress(address);
  const octets: Array<number> | undefined = parseIpv4Octets(normalized);
  if (octets !== void 0) {
    return isLocalOrLanIpv4(octets);
  }
  return isLocalOrLanIpv6(normalized);
}
