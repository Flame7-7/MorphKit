import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  async redirects() {
    return [
      { source: "/t/imageJpeg", destination: "/t/imageConvert?q=Convert%20images%20to%20JPEG", permanent: true },
      { source: "/t/imageWebp", destination: "/t/imageConvert?q=Convert%20images%20to%20WebP", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/offline-assets.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default config;
