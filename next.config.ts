import type { NextConfig } from "next";

const hosted = process.env.VERCEL === "1";
const origin = process.env.CRUISER_API_ORIGIN;
if (
  origin &&
  (!origin.startsWith("https://") || new URL(origin).origin !== origin)
) {
  throw Error("CRUISER_API_ORIGIN must be an HTTPS origin without a path.");
}
const proxy =
  origin ??
  (!hosted && process.env.NEXT_PUBLIC_API_BASE_URL === ""
    ? "http://127.0.0.1:4000"
    : undefined);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    // An explicit API (including the local scripted API) must take precedence
    // over the standalone preview registry route in the app directory.
    return {
      beforeFiles: proxy
        ? [{ source: "/api/:path*", destination: proxy + "/api/:path*" }]
        : [],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    if (!hosted) return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value:
              "connect-src 'self'; img-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  typedRoutes: false,
  allowedDevOrigins: ["127.0.0.1"],
  env: {
    NEXT_PUBLIC_APP_NAME: "Cruiser Copilot",
    NEXT_PUBLIC_JESS_PREVIEW: process.env.VERCEL_ENV === "production" ? "off" : "on",
    ...(hosted || origin ? { NEXT_PUBLIC_API_BASE_URL: "" } : {}),
  },
};

export default nextConfig;
