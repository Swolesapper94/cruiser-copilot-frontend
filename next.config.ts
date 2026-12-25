import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return process.env.NEXT_PUBLIC_API_BASE_URL === ""
      ? [
          {
            source: "/api/:path*",
            destination: "http://127.0.0.1:4000/api/:path*",
          },
        ]
      : [];
  },
  typedRoutes: false,
  allowedDevOrigins: ["127.0.0.1"],
  env: {
    NEXT_PUBLIC_APP_NAME: "Cruiser Copilot",
  },
};

export default nextConfig;
