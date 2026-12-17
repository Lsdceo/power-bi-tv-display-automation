import type { NextConfig } from "next";

const repo = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true" ? "power-bi-tv-display-automation" : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: repo ? `/${repo}` : "",
  assetPrefix: repo ? `/${repo}/` : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
