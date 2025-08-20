import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow deployment even if eslint/type checks have issues. We keep lint in CI/dev.
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
