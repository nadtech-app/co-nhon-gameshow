import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ảnh tịch/CCCD đã nén ở client (~1MB) nhưng vẫn chừa dư.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
