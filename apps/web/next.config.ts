import type { NextConfig } from "next";
import productionOrigins from "@jain/core/production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    if (process.env.NODE_ENV !== "production") return [];
    const api = productionOrigins.api;
    const url = api && URL.canParse(api) ? new URL(api) : null;
    if (!url || url.origin !== api || url.protocol !== "https:")
      throw new Error("The production API origin must be a valid HTTPS origin");
    return [{ source: "/api/v1/:path*", destination: api + "/api/v1/:path*" }];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
