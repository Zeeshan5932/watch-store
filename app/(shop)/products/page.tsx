import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { ShopFilters } from "@/components/shop-filters";
import { findProducts, saleCount, type ShopFilters as F } from "@/lib/products";
import { collectionName, colorIn, isCategory } from "@/lib/shared";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const read = async (p: Props) => Object.fromEntries(Object.entries(await p.searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as F;
const heading = (f: F) => (f.sale ? "Sale" : isCategory(f.category) ? collectionName(f.category) : "All watches");

export async function generateMetadata(p: Props): Promise<Metadata> {
  const f = await read(p);
  return { title: heading(f), alternates: { canonical: isCategory(f.category) ? `/products?category=${f.category}` : "/products" } };
}

export default async function Shop(props: Props) {
  const asked = await read(props);
  const [r, sale] = await Promise.all([findProducts(asked), saleCount()]);
  const f: F = { ...asked, min: r.min?.toString(), max: r.max?.toString() };
  const photo = isCategory(f.category) ? f.category : "hero";
  const at = { hero: "50% 42%", men: "50% 26%", women: "50% 50%", smart: "50% 62%", sports: "50% 48%" }[photo];
  const link = (page: number) => `/products?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as Record<string, string>), page: String(page) })}`;
  return (
    <div>
      <div className="relative flex h-72 items-end overflow-hidden bg-night text-white sm:h-[min(24rem,45dvh)] lg:h-[min(30rem,45dvh)]">
        <Image key={photo} src={`/photos/${photo}.webp`} alt="" fill preload quality={88} sizes="100vw" style={{ objectPosition: at }} className="settle object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-night/90 via-night/25 to-transparent" />
        <h1 className="arrive relative px-5 pb-8 text-5xl sm:px-8 sm:text-6xl lg:px-12 lg:pb-12 lg:text-8xl">{heading(f)}</h1>
      </div>
      <ShopFilters key={JSON.stringify(f)} f={f} total={r.total} sale={sale > 0} />
      <div className="pt-2 pb-20 lg:pb-28">
      {r.products.length ? <ProductGrid products={r.products} eager={4} color={f.color ?? colorIn(f.q ?? "")} /> : (
        <div className="px-4 py-10 sm:px-7 lg:px-11"><p className="mb-5 text-lg">{f.sale && !sale ? "No watch is on sale right now." : "No watch matches this search. Try fewer words or a wider price range."}</p><Link href="/products" className="btn-line">See all watches</Link></div>
      )}
      {r.pages > 1 && (
        <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-5">
          {r.page > 1 && <Link className="btn-line" href={link(r.page - 1)}>Previous</Link>}
          <span className="tabular-nums">Page {r.page} of {r.pages}</span>
          {r.page < r.pages && <Link className="btn-line" href={link(r.page + 1)}>Next</Link>}
        </nav>
      )}
      </div>
    </div>
  );
}
