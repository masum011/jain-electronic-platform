import type { NextConfig } from "next";
import productionOrigins from "@jain/core/production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    if (process.env.NODE_ENV !== "production") return [];
    const api =
      process.env.API_ORIGIN ||
      process.env.NEXT_PUBLIC_API_ORIGIN ||
      (process.env.VERCEL_ENV === "preview" ? undefined : productionOrigins.api);
    const url = api && URL.canParse(api) ? new URL(api) : null;
    const loopback = !process.env.VERCEL && url?.hostname === "127.0.0.1";
    if (
      !url ||
      url.origin !== api ||
      url.hostname.endsWith(".example.com") ||
      (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))
    ) {
      throw new Error("Set API_ORIGIN to the backend HTTPS origin without a path or trailing slash");
    }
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
