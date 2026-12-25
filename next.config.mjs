/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === "production"

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  isProduction
    ? "connect-src 'self' https: wss:"
    : "connect-src 'self' https: http: ws: wss:",
  "frame-src 'self' blob:",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
]

const securityHeaders = [
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=*",
  },
  {
    key: "Content-Security-Policy",
    value: cspDirectives.join("; "),
  },
]

const privateRouteHeaders = [
  {
    key: "X-Robots-Tag",
    value: "noindex, nofollow, noarchive",
  },
  {
    key: "Cache-Control",
    value: "private, no-store, max-age=0",
  },
]

const privateRouteSources = [
  "/checkout/:path*",
  "/confirmation/:path*",
  "/dashboard",
  "/library",
  "/reader/:path*",
  "/login",
  "/register",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe",
  "/yeye-admin-admin",
]

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      ...privateRouteSources.map((source) => ({
        source,
        headers: privateRouteHeaders,
      })),
    ]
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000"}/api/v1/:path*`,
      },
    ]
  },
}

export default nextConfig
