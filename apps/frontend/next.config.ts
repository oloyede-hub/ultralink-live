import type { NextConfig } from 'next';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

const nodeEnv = process.env.NODE_ENV ?? 'development';

const envPath = path.resolve(__dirname, `../../.env.${nodeEnv}`);
const fallbackPath = path.resolve(__dirname, '../../.env');

dotenv.config({
  path: fs.existsSync(envPath) ? envPath : fallbackPath,
});

const nextConfig: NextConfig = {
  transpilePackages: ['react-hot-toast'],
  turbopack: {
    root: path.resolve(__dirname, '../../'),
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'mjmersikxggsqsnzqrlt.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
