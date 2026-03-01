import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  typescript: {
    // Type safety is enforced via `npm run typecheck` before build.
    ignoreBuildErrors: true,
  },
  // Pin trace root to this app so Next.js doesn't pick a parent lockfile.
  outputFileTracingRoot: process.cwd(),
  reactCompiler: true,
  webpack: (config, { dev }) => {
    if (dev) {
      // Avoid filesystem cache corruption on OneDrive-synced folders.
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
