import type { NextConfig } from "next";

const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : null;

// Known while building on a host: "vercel", "netlify" or "" on your own computer.
const host = process.env.VERCEL ? "vercel" : process.env.NETLIFY ? "netlify" : "";
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (host === "netlify" && process.env.URL) || (vercelUrl && `https://${vercelUrl}`) || "http://localhost:3000";
// The local database holds real customer data. It must never be packed with the website.
const keepOut = ["./data/**/*", "./.env*", ...(host ? ["./node_modules/@electric-sql/**/*"] : [])];

const config: NextConfig = {
  env: { HOSTED_ON: host, SITE_URL: site.replace(/\/$/, "") },
  outputFileTracingExcludes: { "/*": keepOut, "next-server": keepOut },
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  images: {
    formats: ["image/webp"],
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
    ],
  }],
};
export default config;
