
import type {NextConfig} from 'next';

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
});


const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        // These rewrites are checked before files from the filesystem are checked
        {
          source: '/:path*(wp-content|wp-includes|wp-admin|xmlrpc.php|wp-login.php|wp-cron.php|sito/:path*|cms/:path*|site/:path*|wp2/:path*|test/:path*|wp1/:path*|shop/:path*|2019/:path*|2020/:path*|news/:path*|wp/:path*|website/:path*|wordpress/:path*|web/:path*|blog/:path*)',
          destination: '/api/bot-blocker',
        },
      ],
    }
  },
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
       {
        protocol: 'https',
        hostname: 'i.ibb.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

// Re-trigger cache build
export default withPWA(nextConfig);
