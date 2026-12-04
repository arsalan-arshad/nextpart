import type { NextConfig } from "next";
import { MEDIA_HEADERS, SECURITY_HEADERS } from "./src/config/security-headers";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: [...SECURITY_HEADERS] },
      // After the rule above, so it wins for this one header.
      { source: "/media/:path*", headers: [...MEDIA_HEADERS] },
    ];
  },
  // Reads the bundled location files from node_modules at runtime.
  serverExternalPackages: ["maxmind", "@ip-location-db/dbip-city-mmdb"],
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
