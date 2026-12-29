import type { NextConfig } from 'next';

const apiOrigin: string =
  process.env.MCBBSMIS_API_ORIGIN ?? 'http://127.0.0.1:5701';

const nextConfig: NextConfig = {
  async rewrites(): Promise<Array<{ source: string; destination: string }>> {
    return [
      {
        source: '/api/:path*',
        destination: `${apiOrigin}/api/:path*`
      }
    ];
  }
};

export default nextConfig;
