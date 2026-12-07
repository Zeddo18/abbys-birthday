import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The birthday site has no server-side routes or runtime data dependencies.
  // Export a fully static site for Cloudflare Pages and keep public media as files.
  output: "export",
  trailingSlash: true
};

export default nextConfig;
