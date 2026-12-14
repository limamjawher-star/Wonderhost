import type {NextConfig} from 'next';
import { TUNISIA_EDITORIAL_PATHS } from './config/tunisia-editorial';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {NEXT_PUBLIC_RELEASE_COMMIT:process.env.COMMIT_REF || process.env.GITHUB_SHA || ''},
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      ...TUNISIA_EDITORIAL_PATHS.map(pathname=>({protocol:'https' as const,hostname:'upload.wikimedia.org',port:'',pathname,search:''})),
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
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
        hostname: '**.supabase.co',
        port: '',
        pathname: '/storage/v1/object/**',
      },
    ],
  },
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/offline.html', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
