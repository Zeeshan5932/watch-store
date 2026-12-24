import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";
import { OpenHelper } from "@/components/helper";
import { Hero } from "@/components/hero";
import { ProductGrid } from "@/components/product-card";
import { Stars } from "@/components/stars";
import { deliveryText, faqs, payWays, wallets } from "@/lib/faq";
import { categoryCounts, featuredProducts, getSettings, newestProducts, priceBands } from "@/lib/products";
import { latestReviews } from "@/lib/reviews";
import { collectionName, photosFor, type Category } from "@/lib/shared";

const TILES: Category[] = ["men", "women", "smart", "sports"];

export default async function Home() {
  const [featured, newest, counts, bands, reviews, s] = await Promise.all([featuredProducts(4), newestProducts(10), categoryCounts(), priceBands(), latestReviews(3), getSettings()]);
  const hero = featured.map((p) => ({ ...p, images: photosFor(p, p.colors[0] ?? "") })).map((p) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[1] ?? p.images[0], thumb: p.images[0], color: p.colors[0] ?? "" }));
  const many = (n: number) => `${n} ${n === 1 ? "watch" : "watches"}`;
  const h2 = "text-4xl sm:text-5xl lg:text-6xl", side = "px-5 sm:px-8 lg:px-12";
  return (
    <>
      {hero.length > 0 ? <Hero watches={hero} pay={payWays(s)} /> : <div className={`${side} pt-40`}><h1 className="text-5xl">New watches are coming soon.</h1></div>}

      <section className={`${side} pt-16 lg:pt-24`}>
        <h2 className={h2}>Who is it for?</h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:mt-12 lg:grid-cols-4">
          {TILES.map((c) => (
            <Link key={c} href={`/products?category=${c}`} className="group rise block">
              <span className="relative block aspect-[4/5] overflow-hidden rounded bg-mist"><Image src={`/photos/tile-${c}.webp`} alt="" fill quality={88} sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-[1400ms] ease-out-soft group-hover:scale-105" /></span>
              <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-lg font-semibold underline-offset-4 group-hover:underline sm:text-xl">{collectionName(c)}</span><span className="text-navy-soft">{many(counts[c] ?? 0)}</span></span>
            </Link>
          ))}
        </div>
      </section>

      {newest.length > 0 && (
        <section className="pt-20 lg:pt-32">
          <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12 ${side}`}><h2 className={h2}>New arrivals</h2><Link href="/products" className="link py-2 text-lg">See all watches</Link></div>
          <ProductGrid products={newest} />
        </section>
      )}

      {bands.length > 1 && (
        <section className="mt-20 bg-gold-light lg:mt-32">
          <div className={`${side} grid gap-8 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-24`}>
            <h2 className={h2}>Start with your budget</h2>
            <div className="border-t border-navy/30">{bands.map((b) => (
              <Link key={b.label} href={b.href} className="group flex items-baseline justify-between gap-5 border-b border-navy/30 py-5 lg:py-6"><span className="font-display text-2xl underline-offset-8 group-hover:underline sm:text-4xl">{b.label}</span><span className="whitespace-nowrap">{many(b.count)}</span></Link>))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-navy text-white">
        <div className="lg:grid lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:aspect-auto"><Image src="/photos/rose.webp" alt="Rose gold watch in window light" fill quality={88} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div>
          <div className={`${side} py-16 lg:px-20 lg:py-28`}>
            <h2 className={h2}>Three steps to your wrist</h2>
            <ol className="mt-10 space-y-8">
              {[["Order in a minute", "Your name, mobile number and address are enough. No account."], ["We call you", "We confirm the watch, the colour and the address. Nothing is sent before that."],
                ["Receive and pay", `Pay the rider in cash${wallets(s).length ? `, or pay earlier with ${wallets(s).join(" or ")}` : ""}. ${deliveryText(s)}`]].map(([t, d], n) => (
                <li key={t} className="flex gap-6"><span className="w-10 shrink-0 font-display text-5xl leading-none text-gold-light">{n + 1}</span><div><h3 className="font-sans text-xl font-semibold">{t}</h3><p className="mt-1 text-lg text-white/80">{d}</p></div></li>))}
            </ol>
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className={`${side} pt-20 lg:pt-32`}>
          <h2 className={h2}>From people who bought</h2>
          <ul className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-12">{reviews.map((r) => (
            <li key={r.id} className="border-t border-navy pt-6"><Stars value={r.rating} /><p className="mt-3 line-clamp-5 text-lg break-words">{r.body}</p><p className="mt-4 text-navy-soft">{r.name}, <Link href={`/products/${r.slug}#reviews`} className="underline underline-offset-4">{r.product}</Link></p></li>))}
          </ul>
        </section>
      )}

      <section className={`${side} grid gap-8 py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-32`}>
        <div><h2 className={h2}>Before you order</h2><div className="mt-7 flex flex-wrap gap-3"><OpenHelper className="btn-navy">Ask the helper</OpenHelper><Link href="/faq" className="btn-line">All questions</Link></div></div>
        <FaqList items={faqs(s).slice(0, 5)} />
      </section>
    </>
  );
}
