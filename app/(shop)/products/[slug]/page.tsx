import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BuyBox } from "@/components/buy-box";
import { ColourProvider } from "@/components/colour";
import { Gallery } from "@/components/gallery";
import { Off, Price } from "@/components/price";
import { ProductGrid } from "@/components/product-card";
import { ReviewForm } from "@/components/review-form";
import { Recent } from "@/components/recent";
import { SaveButton, ShareButton } from "@/components/save-button";
import { Stars } from "@/components/stars";
import { productReviews } from "@/lib/reviews";
import { getSettings, productBySlug, relatedProducts } from "@/lib/products";
import { categoryLabel, formatDate, formatDay, LOW_STOCK, money, whatsappLink } from "@/lib/shared";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ color?: string | string[] }> };
const find = cache((slug: string) => productBySlug(slug));

export async function generateMetadata(p: Props): Promise<Metadata> {
  const w = await find((await p.params).slug);
  if (!w) notFound();
  return { title: w.name, description: w.description.slice(0, 160), alternates: { canonical: `/products/${w.slug}` }, openGraph: { title: `${w.name}, ${money(w.price)}`, images: w.images.slice(0, 1) } };
}

export default async function ProductPage(props: Props) {
  const p = await find((await props.params).slug);
  if (!p) notFound();
  const asked = String((await props.searchParams).color ?? ""), first = p.colors.includes(asked) ? asked : p.colors[0] ?? "";
  const shown = new Set(Object.values(p.photo_colors)), noPhoto = shown.size ? p.colors.filter((c) => !shown.has(c)) : [];
  const [related, s, reviews] = await Promise.all([relatedProducts(p), getSettings(), productReviews(p.id)]);
  const specs = ([["Brand", p.brand], ["Movement", p.movement], ["Case size", p.dial_size], ["Strap", p.strap], ["Water resistance", p.water_resistance], ["Warranty", p.warranty]] as const).filter(([, v]) => v);
  // Price, stock and rating for Google. "<" is written as a code, so that no text can end the script early.
  const url = `${process.env.SITE_URL}/products/${p.slug}`;
  const google = JSON.stringify({
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.slug, url, ...(p.description && { description: p.description }),
    ...(p.images.length && { image: p.images.map((u) => new URL(u, url).href) }), ...(p.brand && { brand: { "@type": "Brand", name: p.brand } }), ...(p.colors.length && { color: p.colors.join(", ") }),
    offers: { "@type": "Offer", url, price: p.price, priceCurrency: "PKR", availability: `https://schema.org/${p.stock ? "InStock" : "OutOfStock"}` },
    ...(p.reviews && { aggregateRating: { "@type": "AggregateRating", ratingValue: Number((p.rating ?? 0).toFixed(1)), reviewCount: p.reviews } }),
  }).replace(/</g, "\\u003c");
  return (
    <div className="pb-28 lg:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: google }} />
      <ColourProvider key={first} first={first}>
      <div className="pt-18 lg:grid lg:max-w-[82rem] lg:grid-cols-2 lg:items-start lg:gap-14 lg:px-12 lg:pt-28">
        <Gallery p={{ images: p.images, photo_colors: p.photo_colors, name: p.name, slug: p.slug, gift_box: p.gift_box }} />
        <div className="px-5 pt-7 sm:px-8 lg:px-0 lg:pt-0">
          <nav aria-label="You are here" className="mb-5 text-ink-soft"><Link className="underline-offset-4 hover:underline" href="/products">Watches</Link> / <Link className="underline-offset-4 hover:underline" href={`/products?category=${p.category}`}>{categoryLabel(p.category)}</Link></nav>
          <h1 className="text-4xl leading-[1.05] sm:text-5xl">{p.name}</h1>
          {p.reviews ? <a href="#reviews" className="mt-3 inline-flex min-h-11 items-center underline-offset-4 hover:underline"><Stars value={p.rating ?? 0} /><span className="ml-2 text-ink-soft">{p.reviews} review{p.reviews === 1 ? "" : "s"}</span></a> : null}
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-3xl font-semibold"><Price p={p} /><Off p={p} /></p>
          {s.sale_on && s.sale_ends && (!s.sale_category || s.sale_category === p.category) && p.was && p.price !== p.sale_price && <p className="mt-1 text-ink-soft">{s.sale_name || "Sale"} price, until {formatDay(`${s.sale_ends}T12:00:00Z`)}</p>}
          <p className={`mt-2 ${p.stock === 0 ? "text-danger" : p.stock <= LOW_STOCK ? "text-gold-ink" : "text-ok"}`}>{p.stock === 0 ? "Sold out" : p.stock <= LOW_STOCK ? `Only ${p.stock} left` : "In stock"}</p>
          <div className="mt-6"><BuyBox id={p.id} name={p.name} price={p.price} stock={p.stock} colors={p.colors} noPhoto={noPhoto} /></div>
          <div className="mt-3 flex gap-3"><SaveButton id={p.id} name={p.name} text /><ShareButton name={p.name} /></div>
          {p.description && <p className="mt-7 max-w-prose leading-relaxed whitespace-pre-line">{p.description}</p>}
          {p.gift_box && <p className="mt-6 flex items-center gap-4"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden className="shrink-0 text-gold"><path d="M4.500 13h19v11h-19ZM3 8.500h22V13H3ZM14 8.500V24M14 8.500c-2-5-7.500-4.500-6-1 .5 1 3 1 6 1Zm0 0c2-5 7.500-4.500 6-1-.5 1-3 1-6 1Z" /></svg><span><span className="font-semibold">Comes in our Azvora gift box</span><span className="block text-ink-soft">Black, with a gold line and a soft cushion inside.</span></span></p>}
          {s.photo_promise && <p className="mt-6 flex gap-4 border-y border-line py-5"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden className="mt-0.5 shrink-0 text-gold"><path d="M3 8.5h5.5L10.5 5.5h7l2 3H25v14H3Z" /><circle cx="14" cy="15" r="4.5" /></svg><span><span className="font-semibold">See your own watch first</span><span className="block text-ink-soft">Before we send it, you get a photo of it on WhatsApp.</span></span></p>}
          <p className="mt-6 text-ink-soft">Pay by cash on delivery. {s.delivery_fee ? `Delivery ${money(s.delivery_fee)}${s.free_delivery_over ? `, free over ${money(s.free_delivery_over)}` : ""}.` : "Free delivery."} <Link className="link text-ink" href="/faq">Common questions</Link></p>
          {s.whatsapp && <a className="btn-line mt-5" href={whatsappLink(s.whatsapp, p.stock ? `Hello, I have a question about ${p.name}.` : `Hello, please tell me when ${p.name} is back in stock.`)} target="_blank" rel="noopener noreferrer">{p.stock ? "Ask on WhatsApp" : "Tell me when it is back"}</a>}
          {specs.length > 0 && (
            <dl className="mt-8 border-t border-line">
              {specs.map(([k, v]) => <div key={k} className="grid grid-cols-[9.5rem_1fr] border-b border-line py-3"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
      </ColourProvider>
      <section id="reviews" className="grid gap-10 px-5 pt-20 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:px-12 lg:pt-28">
        <div>
          <h2 className="text-4xl sm:text-5xl">Reviews</h2>
          {p.reviews ? <p className="mt-5 flex items-center gap-3"><span className="text-4xl tabular-nums">{(p.rating ?? 0).toFixed(1)}</span><span><Stars value={p.rating ?? 0} /><span className="block text-sm text-ink-soft">From {p.reviews} buyer{p.reviews === 1 ? "" : "s"}</span></span></p>
            : <p className="mt-4 text-ink-soft">No reviews yet. The first one can be yours after your watch is delivered.</p>}
        </div>
        <div>
          {reviews.length > 0 && <ul className="mb-8 border-t border-line">{reviews.map((r) => (
            <li key={r.id} className="border-b border-line py-6"><Stars value={r.rating} /><p className="mt-2 max-w-prose break-words whitespace-pre-line">{r.body}</p><p className="mt-2 text-sm text-ink-soft">{r.name}, {formatDate(r.created_at)}. Bought here</p></li>))}</ul>}
          <details><summary className="btn-line w-fit list-none">Write a review</summary><div className="pt-8"><ReviewForm productId={p.id} /></div></details>
        </div>
      </section>
      {related.length > 0 && <section className="pt-24 lg:pt-32"><h2 className="mb-10 px-5 text-4xl sm:px-8 sm:text-5xl lg:px-12">You may also like</h2><ProductGrid products={related} /></section>}
      <Recent id={p.id} />
    </div>
  );
}
