import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BuyBox } from "@/components/buy-box";
import { ColourProvider } from "@/components/colour";
import { Gallery } from "@/components/gallery";
import { ProductGrid } from "@/components/product-card";
import { ReviewForm } from "@/components/review-form";
import { Recent } from "@/components/recent";
import { SaveButton, ShareButton } from "@/components/save-button";
import { Stars } from "@/components/stars";
import { Wrist } from "@/components/wrist";
import { productReviews } from "@/lib/reviews";
import { payWays } from "@/lib/faq";
import { caseSize } from "@/lib/wrist";
import { marksOf } from "@/lib/wrist-samples";
import { getSettings, productBySlug, relatedProducts } from "@/lib/products";
import { categoryLabel, formatDate, LOW_STOCK, money, whatsappLink } from "@/lib/shared";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ color?: string | string[] }> };
const find = cache((slug: string) => productBySlug(slug));

export async function generateMetadata(p: Props): Promise<Metadata> {
  const w = await find((await p.params).slug);
  return w ? { title: w.name, description: w.description.slice(0, 160), openGraph: { title: `${w.name}, ${money(w.price)}`, images: w.images.slice(0, 1) } } : {};
}

export default async function ProductPage(props: Props) {
  const p = await find((await props.params).slug);
  if (!p) notFound();
  const asked = String((await props.searchParams).color ?? ""), first = p.colors.includes(asked) ? asked : p.colors[0] ?? "";
  const shown = new Set(Object.values(p.photo_colors)), noPhoto = shown.size ? p.colors.filter((c) => !shown.has(c)) : [];
  const [related, s, reviews] = await Promise.all([relatedProducts(p), getSettings(), productReviews(p.id)]);
  const specs = ([["Brand", p.brand], ["Movement", p.movement], ["Case size", p.dial_size], ["Strap", p.strap], ["Water resistance", p.water_resistance], ["Warranty", p.warranty]] as const).filter(([, v]) => v);
  return (
    <div className="pb-28 lg:pb-24">
      <ColourProvider key={first} first={first}>
      <div className="pt-18 lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-14 lg:px-8 lg:pt-28 xl:px-0">
        <Gallery p={{ images: p.images, photo_colors: p.photo_colors, colors: p.colors, category: p.category, strap: p.strap, name: p.name, slug: p.slug }} marks={marksOf(p)} />
        <div className="px-5 pt-7 sm:px-8 lg:px-0 lg:pt-0">
          <nav aria-label="You are here" className="mb-5 text-navy-soft"><Link className="underline-offset-4 hover:underline" href="/products">Watches</Link> / <Link className="underline-offset-4 hover:underline" href={`/products?category=${p.category}`}>{categoryLabel(p.category)}</Link></nav>
          <h1 className="text-4xl leading-[1.05] sm:text-5xl">{p.name}</h1>
          {p.reviews ? <a href="#reviews" className="mt-3 inline-flex min-h-11 items-center underline-offset-4 hover:underline"><Stars value={p.rating ?? 0} /><span className="ml-2 text-navy-soft">{p.reviews} review{p.reviews === 1 ? "" : "s"}</span></a> : null}
          <p className="mt-4 text-2xl tabular-nums">{money(p.price)}</p>
          <p className={`mt-2 ${p.stock === 0 ? "text-danger" : p.stock <= LOW_STOCK ? "text-gold-ink" : "text-ok"}`}>{p.stock === 0 ? "Sold out" : p.stock <= LOW_STOCK ? `Only ${p.stock} left` : "In stock"}</p>
          <div className="mt-6"><BuyBox id={p.id} name={p.name} price={p.price} stock={p.stock} colors={p.colors} noPhoto={noPhoto} /></div>
          <div className="mt-3 flex gap-3"><SaveButton id={p.id} name={p.name} text /><ShareButton name={p.name} /></div>
          {p.description && <p className="mt-7 max-w-prose leading-relaxed whitespace-pre-line">{p.description}</p>}
          {s.photo_promise && <p className="mt-6 flex gap-4 border-y border-line py-5"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden className="mt-0.5 shrink-0 text-gold"><path d="M3 8.5h5.5L10.5 5.5h7l2 3H25v14H3Z" /><circle cx="14" cy="15" r="4.5" /></svg><span><span className="font-semibold">See your own watch first</span><span className="block text-navy-soft">Before we send it, you get a photo of it on WhatsApp.</span></span></p>}
          <p className="mt-6 text-navy-soft">Pay by {payWays(s)}. {s.delivery_fee ? `Delivery ${money(s.delivery_fee)}${s.free_delivery_over ? `, free over ${money(s.free_delivery_over)}` : ""}.` : "Free delivery."} <Link className="link text-navy" href="/faq">Common questions</Link></p>
          {s.whatsapp && <a className="btn-line mt-5" href={whatsappLink(s.whatsapp, `Hello, I have a question about ${p.name}.`)} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>}
          {specs.length > 0 && (
            <dl className="mt-8 border-t border-line">
              {specs.map(([k, v]) => <div key={k} className="grid grid-cols-[9.5rem_1fr] border-b border-line py-3"><dt className="text-navy-soft">{k}</dt><dd>{v}{k === "Case size" && caseSize(v) && <a href="#wrist" className="link block w-fit sm:ml-4 sm:inline-block">See it on your wrist</a>}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
      <Wrist p={{ name: p.name, colors: p.colors, category: p.category, dial_size: p.dial_size, strap: p.strap, images: p.images, photo_colors: p.photo_colors }} marks={marksOf(p)} />
      </ColourProvider>
      <section id="reviews" className="grid gap-10 px-5 pt-20 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:px-12 lg:pt-28">
        <div>
          <h2 className="text-4xl sm:text-5xl">Reviews</h2>
          {p.reviews ? <p className="mt-5 flex items-center gap-3"><span className="text-4xl tabular-nums">{(p.rating ?? 0).toFixed(1)}</span><span><Stars value={p.rating ?? 0} /><span className="block text-sm text-navy-soft">From {p.reviews} buyer{p.reviews === 1 ? "" : "s"}</span></span></p>
            : <p className="mt-4 text-navy-soft">No reviews yet. The first one can be yours after your watch is delivered.</p>}
        </div>
        <div>
          {reviews.length > 0 && <ul className="mb-8 border-t border-line">{reviews.map((r) => (
            <li key={r.id} className="border-b border-line py-6"><Stars value={r.rating} /><p className="mt-2 max-w-prose break-words whitespace-pre-line">{r.body}</p><p className="mt-2 text-sm text-navy-soft">{r.name}, {formatDate(r.created_at)}. Bought here</p></li>))}</ul>}
          <details><summary className="btn-line w-fit list-none">Write a review</summary><div className="pt-8"><ReviewForm productId={p.id} /></div></details>
        </div>
      </section>
      {related.length > 0 && <section className="pt-24 lg:pt-32"><h2 className="mb-10 px-5 text-4xl sm:px-8 sm:text-5xl lg:px-12">You may also like</h2><ProductGrid products={related} /></section>}
      <Recent id={p.id} />
    </div>
  );
}
