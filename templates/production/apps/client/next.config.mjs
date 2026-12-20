const apiOrigin =
  process.env.MCBBSMIS_API_ORIGIN ?? 'http://127.0.0.1:5701';

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiOrigin}/api/:path*`
      }
    ];
  }
};

export default nextConfig;
