import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
