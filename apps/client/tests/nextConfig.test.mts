import { afterEach, describe, expect, it, vi } from 'vitest';

interface IRewriteRule {
  source: string;
  destination: string;
}

const ORIGINAL_API_ORIGIN: string | undefined = process.env.MCBBSMIS_API_ORIGIN;

afterEach((): void => {
  if (ORIGINAL_API_ORIGIN === undefined) {
    delete process.env.MCBBSMIS_API_ORIGIN;
  } else {
    process.env.MCBBSMIS_API_ORIGIN = ORIGINAL_API_ORIGIN;
  }
  vi.resetModules();
});

async function resolveRewrites(): Promise<IRewriteRule[] | null | undefined> {
  const nextConfigModule: typeof import('../next.config') =
    await import('../next.config');
  const rewrites:
    Promise<IRewriteRule[] | null> | IRewriteRule[] | null | undefined =
    nextConfigModule.default.rewrites?.();

  if (rewrites === undefined) {
    return rewrites;
  }

  return await rewrites;
}

describe('next.config', (): void => {
  it('should proxy /api requests to the default server origin', async (): Promise<void> => {
    delete process.env.MCBBSMIS_API_ORIGIN;
    vi.resetModules();

    const rewrites: IRewriteRule[] | null | undefined = await resolveRewrites();

    expect(rewrites).toEqual([
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:5701/api/:path*'
      }
    ]);
  });

  it('should honor MCBBSMIS_API_ORIGIN when configured', async (): Promise<void> => {
    process.env.MCBBSMIS_API_ORIGIN = 'http://127.0.0.1:5801';
    vi.resetModules();

    const rewrites: IRewriteRule[] | null | undefined = await resolveRewrites();

    expect(rewrites).toEqual([
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:5801/api/:path*'
      }
    ]);
  });
});
