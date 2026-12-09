import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for deployment to static hosting (ZCode Sites / Vercel /
  // any CDN). The Teknisi Simulator is fully client-side: the game runs on
  // HTML5 Canvas and progress is stored in the browser's localStorage, so no
  // Node server or SSR data is needed.
  output: "export",
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
