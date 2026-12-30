import type { NextConfig } from "next";

const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : null;

// Known while building on a host: "vercel", "netlify" or "" on your own computer.
const host = process.env.VERCEL ? "vercel" : process.env.NETLIFY ? "netlify" : "";
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (host === "netlify" && process.env.URL) || (vercelUrl && `https://${vercelUrl}`) || "http://localhost:3000";
// The local database holds real customer data. It must never be packed with the website.
const keepOut = ["./data/**/*", "./.env*", ...(host ? ["./node_modules/@electric-sql/**/*"] : [])];

// What a page may load. Next.js needs its small inline scripts. Only the built website gets this, because `npm run dev` needs more.
const csp = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob:${supabase ? ` https://${supabase}` : ""}`,
  "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  env: { HOSTED_ON: host, SITE_URL: site.replace(/\/$/, "") },
  outputFileTracingExcludes: { "/*": keepOut, "next-server": keepOut },
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  poweredByHeader: false,
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 7 * 24 * 3600, // seconds. A photo you replace under the same name shows after a week at most
    qualities: [75, 88],
    localPatterns: [{ pathname: "/samples/**" }, { pathname: "/uploads/**" }, { pathname: "/photos/**" }, { pathname: "/logo/**" }],
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase, pathname: "/storage/v1/object/public/**" }] : [],
  },
  headers: async () => [{
    source: "/((?!_next/).*)",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
      ...(host ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ],
  }],
};
export default config;
