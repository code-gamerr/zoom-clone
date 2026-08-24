import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: false,
  allowedDevOrigins: ["http://127.0.0.1:5173", "http://localhost:5173"],
  // Silence monorepo lockfile root inference warning.
  outputFileTracingRoot: path.join(rootDir, ".."),
  // Zoom marketing JS expects /dist/assets/* (live site paths).
  async rewrites() {
    return [
      { source: "/dist/assets/:path*", destination: "/assets/zoom/assets/:path*" },
      { source: "/dist/main.v1.css", destination: "/assets/meetings/css/main.v1.css" },
    ];
  },
  // API/WS are proxied by server.mjs (WebSocket-capable).
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@zoom": path.join(rootDir, "public/assets/zoom"),
    };
    config.module.rules.push({
      test: /\.html$/,
      type: "asset/source",
    });
    return config;
  },
};

export default nextConfig;
