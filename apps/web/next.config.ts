import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: { typedRoutes: true },
  webpack(config) {
    // Prevent pnpm symlink path-casing divergence on Windows (C:\Claude vs C:\claude)
    // causing webpack to load duplicate React context instances.
    config.resolve.symlinks = false
    return config
  },
}

export default nextConfig
