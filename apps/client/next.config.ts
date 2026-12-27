import type { NextConfig } from 'next';

import type { IRewriteRule } from './src/interfaces/IRewriteRule';

const apiOrigin: string =
  process.env.MCBBSMIS_API_ORIGIN ?? 'http://127.0.0.1:5701';

const nextConfig: NextConfig = {
  async rewrites(): Promise<IRewriteRule[]> {
    return [
      {
        source: '/api/:path*',
        destination: `${apiOrigin}/api/:path*`
      }
    ];
  }
};

export default nextConfig;
