import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // This app lives in a subfolder of the Express backend repo, which has its
  // own lockfile. Pin the Turbopack root so Next infers it correctly.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
