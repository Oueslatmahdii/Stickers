import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is disabled on purpose: every market-data value is fetched
  // in the browser through our own API routes (which cache provider responses
  // themselves), so there is nothing useful to prerender on the server.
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
