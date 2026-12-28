import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  // Projects used to be called applications and kept their ids.
  redirects: async () => [{ source: '/applications/:id', destination: '/projects/:id', permanent: false }],
};

export default nextConfig;
