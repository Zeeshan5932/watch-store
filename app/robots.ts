import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/order/", "/checkout", "/cart"] }, sitemap: `${process.env.SITE_URL}/sitemap.xml` };
}
