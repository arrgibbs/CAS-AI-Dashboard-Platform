import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@cas/ui", "@cas/shared-types"],
};

export default nextConfig;
