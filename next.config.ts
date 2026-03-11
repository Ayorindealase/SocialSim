import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["openai"],
  // Produces a self-contained .next/standalone folder used by the Docker runner
  output: "standalone",
};

export default nextConfig;
