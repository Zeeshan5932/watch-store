import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";
import { OpenHelper } from "@/components/helper";
import { Hero } from "@/components/hero";
import { ProductGrid } from "@/components/product-card";
import { Promises } from "@/components/promises";
import { RunningDial } from "@/components/running-dial";
import { Stars } from "@/components/stars";
import { deliveryText, faqs } from "@/lib/faq";
import { categoryCounts, featuredProducts, getSettings, newestProducts, priceBands } from "@/lib/products";
import { latestReviews } from "@/lib/reviews";
import { BOX_OPEN, collectionName, photosFor, type Category } from "@/lib/shared";

/** Wide photo, the part of it to keep on every screen, and the width on large screens. */
const TILES: [Category, string, string][] = [["men", "object-[50%_24%]", "lg:col-span-7"], ["women", "object-[62%_50%]", "lg:col-span-5"], ["smart", "object-[25%_60%]", "lg:col-span-5"], ["sports", "object-[55%_50%]", "lg:col-span-7"]];

export default async function Home() {
  const [featured, newest, counts, bands, reviews, s] = await Promise.all([featuredProducts(4), newestProducts(8), categoryCounts(), priceBands(), latestReviews(3), getSettings()]);
  const hero = featured.map((p) => ({ ...p, images: photosFor(p, p.colors[0] ?? "") })).map((p) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, was: p.was, image: p.images[1] ?? p.images[0], thumb: p.images[0], color: p.colors[0] ?? "" }));
  const many = (n: number) => `${n} ${n === 1 ? "watch" : "watches"}`;
  const h2 = "text-4xl sm:text-5xl lg:text-6xl", side = "px-5 sm:px-8 lg:px-12";
  return (
    <>
      {hero.length > 0 ? <Hero watches={hero} /> : <div className={`${side} pt-40`}><h1 className="text-5xl">New watches are coming soon.</h1></div>}
      <Promises s={s} />

      <section className="pt-16 lg:pt-24">
        <h2 className={`${side} ${h2}`}>Shop by collection</h2>
        <div className={`${side} mt-7 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-12 lg:gap-5`}>
          {TILES.map(([c, at, wide]) => (
            <Link key={c} href={`/products?category=${c}`} className={`group relative block h-60 overflow-hidden rounded-xl bg-night text-white sm:h-96 lg:h-[27rem] ${wide}`}>
              <Image src={`/photos/${c}.webp`} alt="" fill quality={88} sizes="(min-width: 1024px) 60vw, 50vw" className={`object-cover transition-transform duration-[1800ms] ease-out-soft motion-safe:group-hover:scale-105 ${at}`} />
              <span className="absolute inset-0 bg-linear-to-t from-night/85 via-night/10 to-transparent" />
              <span className={`absolute inset-x-0 bottom-0 flex flex-col gap-x-4 p-4 sm:flex-row sm:items-baseline sm:justify-between sm:p-6 lg:p-8`}><span className="font-display text-xl leading-tight sm:whitespace-nowrap underline decoration-transparent decoration-1 underline-offset-8 transition-colors duration-300 group-hover:decoration-white sm:text-3xl lg:text-4xl">{collectionName(c)}</span><span className="whitespace-nowrap text-white/85">{many(counts[c] ?? 0)}</span></span>
            </Link>
          ))}
        </div>
      </section>

      {newest.length > 0 && (
        <section className="pt-20 lg:pt-28">
          <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 lg:mb-12 ${side}`}><h2 className={h2}>New arrivals</h2><Link href="/products" className="link py-2 text-lg">See all watches</Link></div>
          <ProductGrid products={newest} />
        </section>
      )}

      <section className="deep relative mt-20 overflow-clip bg-[#020206] text-white lg:mt-28">
        <div className="relative aspect-[4/3] max-lg:mask-b-from-60% lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[68%] lg:mask-l-from-60%"><Image src="/photos/movement.webp" alt="The gears inside a mechanical watch" fill quality={88} sizes="(min-width: 1024px) 68vw, 100vw" className="drift object-cover" /></div>
        <div className={`relative pb-16 lg:py-32 ${side}`}>
          <div className="max-w-lg">
            <h2 className={h2}>Automatic or quartz?</h2>
            <dl className="mt-10 space-y-7 text-lg">
              <div className="relative pl-32 sm:pl-38"><dt className="font-semibold"><span className="absolute top-1 left-0"><RunningDial kind="automatic" /></span>Automatic</dt><dd className="mt-1 text-white/80">Gears and a spring. It winds itself as your wrist moves, so it never needs a battery. The second hand glides.</dd><dd><Link href="/products?q=automatic" className="link inline-flex min-h-11 items-center">See automatic watches</Link></dd></div>
              <div className="relative pl-32 sm:pl-38"><dt className="font-semibold"><span className="absolute top-1 left-0"><RunningDial kind="quartz" /></span>Quartz</dt><dd className="mt-1 text-white/80">A small battery keeps the time. Very exact, light, and ready whenever you pick it up. The second hand ticks.</dd><dd><Link href="/products?q=quartz" className="link inline-flex min-h-11 items-center">See quartz watches</Link></dd></div>
            </dl>
          </div>
        </div>
      </section>

      {newest.some((p) => p.gift_box) && (
        <section className="soft grid items-center lg:grid-cols-[1.35fr_1fr]">
          <div className="relative aspect-[3/2] lg:h-full lg:min-h-[36rem] lg:aspect-auto"><Image src={BOX_OPEN} alt="Open black Azvora gift box with a gold line, the silver logo in the lid and a soft cushion" fill quality={88} sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" /></div>
          <div className={`${side} py-14 lg:px-20`}>
            <h2 className={h2}>Ready to give</h2>
            <p className="mt-6 max-w-md text-lg text-ink-soft">Your watch comes in our own black box, with a gold line outside and a soft cushion inside. No wrapping needed.</p>
            <Link href="/products" className="btn-gold mt-8">Choose a watch</Link>
          </div>
        </section>
      )}

      {bands.length > 1 && (
        <section className={`${side} py-20 lg:py-28`}>
          <h2 className={h2}>Start with your budget</h2>
          <div className="mt-7 grid gap-3 sm:grid-cols-3 lg:mt-10 lg:gap-5">{bands.map((b) => (
            <Link key={b.label} href={b.href} className="group flex items-baseline justify-between gap-4 rounded-xl bg-mist p-5 transition-colors duration-300 hover:bg-brand hover:text-white sm:flex-col sm:gap-1 sm:p-7 lg:p-9"><span className="font-display text-2xl lg:text-3xl">{b.label}</span><span className="whitespace-nowrap text-ink-soft group-hover:text-white/85">{many(b.count)}</span></Link>))}
          </div>
        </section>
      )}

      <section className="bg-band text-white">
        <div className="lg:grid lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:aspect-auto"><Image src="/photos/rose.webp" alt="Rose gold watch in window light" fill quality={88} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div>
          <div className={`${side} py-16 lg:px-20 lg:py-28`}>
            <h2 className={h2}>Three steps to your wrist</h2>
            <ol className="mt-10 space-y-8">
              {[["Order in a minute", "Your name, mobile number and address are enough. No account."], ["We call you", `We confirm the watch, the colour and the address.${s.photo_promise ? " Then we send a photo of your own watch on WhatsApp before it leaves." : " Nothing is sent before that."}`],
                ["Receive and pay", `Pay the rider in cash. ${deliveryText(s)}`]].map(([t, d], n) => (
                <li key={t} className="flex gap-6"><span className="w-10 shrink-0 font-display text-5xl leading-none text-gold-light">{n + 1}</span><div><h3 className="font-sans text-xl font-semibold">{t}</h3><p className="mt-1 text-lg text-white/80">{d}</p></div></li>))}
            </ol>
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className={`${side} pt-20 lg:pt-32`}>
          <h2 className={h2}>From people who bought</h2>
          <ul className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-12">{reviews.map((r) => (
            <li key={r.id} className="border-t border-ink pt-6"><Stars value={r.rating} /><p className="mt-3 line-clamp-5 text-lg break-words">{r.body}</p><p className="mt-4 text-ink-soft">{r.name}, <Link href={`/products/${r.slug}#reviews`} className="underline underline-offset-4">{r.product}</Link></p></li>))}
          </ul>
        </section>
      )}

      <section className={`soft ${reviews.length ? "mt-20 lg:mt-32" : ""} grid gap-8 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-24 ${side}`}>
        <div><h2 className={h2}>Before you order</h2><div className="mt-7 flex flex-wrap gap-3"><OpenHelper className="btn-gold">Ask the helper</OpenHelper><Link href="/faq" className="btn-line">All questions</Link></div></div>
        <FaqList items={faqs(s).slice(0, 5)} />
      </section>
    </>
  );
}
