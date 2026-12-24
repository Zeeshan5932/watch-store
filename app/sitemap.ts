import type { MetadataRoute } from "next";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL!;
  const rows = await query<{ slug: string }>("select slug from products where active");
  return ["", "/products", "/track", "/returns", "/contact", "/faq", "/privacy", ...rows.map((r) => `/products/${r.slug}`)].map((p) => ({ url: base + p }));
}
