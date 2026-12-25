import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Previews are local blob: URLs, which the image optimizer cannot fetch.
    unoptimized: true,
  },
};

export default nextConfig;
