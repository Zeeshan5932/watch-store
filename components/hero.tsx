"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { buyLink } from "@/lib/cart";
import { money } from "@/lib/shared";

export type HeroWatch = { id: string; slug: string; name: string; price: number; image: string; thumb: string; color: string };

/** One watch at a time. The background is the same photo, blurred, so the whole screen takes the watch's own colour. */
export function Hero({ watches, pay }: { watches: HeroWatch[]; pay: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const w = watches[i];
  return (
    <section aria-label="Chosen watches" className="relative flex h-svh min-h-[640px] flex-col justify-end overflow-hidden bg-navy-deep text-white lg:min-h-[700px]">
      {watches.map((x, n) => (
        <div key={x.id} aria-hidden={n !== i} className={`absolute inset-0 transition-[opacity,visibility] duration-1000 ${n === i ? "opacity-100" : "invisible opacity-0"}`}>
          <Image src={x.image} alt="" fill sizes="64px" className="scale-150 object-cover blur-3xl saturate-150" />
          <div className="absolute inset-0 bg-linear-to-t from-navy-deep/85 via-navy-deep/45 to-navy-deep/35 lg:bg-linear-to-r lg:from-navy-deep lg:via-navy-deep/85 lg:to-navy-deep/20" />
          <div className={`absolute inset-x-0 top-0 h-[56%] mask-b-from-60% mask-b-to-97% transition-transform duration-[1600ms] ease-out-soft lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[60%] lg:mask-b-from-100% lg:mask-b-to-100% lg:mask-l-from-50% ${n === i ? "" : "motion-safe:scale-110"}`}>
            <Image src={x.image} alt={x.name} fill preload={n === 0} quality={88} sizes="(min-width: 1024px) 60vw, 100vw" style={{ animationPlayState: paused ? "paused" : "running" }} className="camera object-cover" />
            {n === i && <span aria-hidden className="glint glint-once" />}
          </div>
        </div>
      ))}
      <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-navy-deep/70 to-transparent" />
      <div className="absolute inset-0 hidden bg-linear-to-t from-navy-deep/85 via-navy-deep/10 via-40% to-transparent lg:block" />
      <div className="absolute inset-0 hidden bg-linear-to-r from-navy-deep/80 from-35% to-transparent to-65% lg:block" />

      <div className="relative px-5 pb-5 sm:px-8 lg:px-12 lg:pb-8">
        <h1 className="arrive text-[2.45rem] leading-[1.06] sm:text-6xl xl:text-[5.25rem]"><span className="block">Choose it today.</span> <span className="block">Pay at your door.</span></h1>
        <div key={w.id} className="swap mt-5 flex flex-wrap items-center gap-x-8 gap-y-4 lg:mt-9">
          <p className="text-lg"><Link href={`/products/${w.slug}`} className="font-semibold underline-offset-4 hover:underline">{w.name}</Link><span className="ml-3 tabular-nums text-white/85">{money(w.price)}</span></p>
          <div className="flex w-full gap-3 sm:w-auto">
            <Link href={buyLink(w.id, 1, w.color)} prefetch={false} className="btn flex-1 bg-white text-navy-deep hover:bg-gold-light px-6 sm:px-9">Buy now</Link>
            <Link href="/products" className="btn flex-1 border border-white/50 px-5 hover:border-white sm:px-8">All watches</Link>
          </div>
        </div>
        {watches.length > 1 && (
          <div className="mt-6 flex items-end gap-3 lg:mt-14 lg:gap-6">
            {watches.map((x, n) => (
              <button key={x.id} type="button" onClick={() => { setI(n); setPaused(true); }} aria-pressed={n === i} aria-label={`Show ${x.name}`} className="group flex-1 text-left lg:max-w-64">
                <span className="hidden items-center gap-3 pb-3 lg:flex"><span className="relative size-12 overflow-hidden rounded"><Image src={x.thumb} alt="" fill sizes="48px" className="object-cover" /></span><span className={n === i ? "" : "text-white/70 group-hover:text-white"}>{x.name}</span></span>
                <span className="block py-4 lg:py-0"><span className="block h-px overflow-hidden bg-white/35">
                  {n === i && <span onAnimationEnd={() => setI((i + 1) % watches.length)} style={{ animationPlayState: paused ? "paused" : "running" }} className="hero-timer block h-full origin-left bg-gold-light" />}
                </span></span>
              </button>
            ))}
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play" : "Pause"} className="-my-2 -mr-3 grid size-11 shrink-0 place-items-center motion-reduce:hidden">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d={paused ? "M4 2l10 6-10 6Z" : "M3 2h3.500v12H3ZM9.500 2H13v12H9.500Z"} /></svg>
            </button>
          </div>
        )}
        <p className="mt-1 pr-16 text-sm lg:pr-0 text-white/85 lg:mt-6">Pay by {pay}. We call you before we send anything.</p>
      </div>
    </section>
  );
}
