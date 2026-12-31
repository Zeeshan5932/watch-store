"use client";
import Link from "next/link";
import { useState } from "react";
import { useReady } from "@/lib/cart";
import { saved, useWatches } from "@/lib/lists";
import { categoryLabel, photosFor, type CardProduct } from "@/lib/shared";
import { Price } from "./price";
import { ProductGrid } from "./product-card";
import { Stars } from "./stars";
import { WatchImage } from "./watch-image";

const ROWS: [string, (p: CardProduct) => React.ReactNode][] = [
  ["Price", (p) => <span className="font-semibold"><Price p={p} /></span>], ["Stock", (p) => (p.stock ? "In stock" : "Sold out")],
  ["Type", (p) => categoryLabel(p.category)], ["Movement", (p) => p.movement], ["Case size", (p) => p.dial_size], ["Strap", (p) => p.strap], ["Gift box", (p) => (p.gift_box ? "Yes" : "No")],
  ["Colours", (p) => p.colors.join(", ")], ["Water resistance", (p) => p.water_resistance], ["Warranty", (p) => p.warranty],
  ["Reviews", (p) => (p.reviews ? <Stars value={p.rating ?? 0} count={p.reviews} /> : "None yet")],
];

export function SavedWatches() {
  const ids = saved.use(), ready = useReady(), { watches, loading, error, retry } = useWatches(ids), [compare, setCompare] = useState(false);
  const side = "px-5 sm:px-8 lg:px-12";
  if (error) return <div className={side}><p className="mb-5 text-lg">Your saved watches could not load. Check your internet.</p><button type="button" className="btn-line" onClick={retry}>Try again</button></div>;
  if (!ready || loading) return <p className={`${side} text-ink-soft`} role="status">Loading your watches</p>;
  if (!watches.length) return <div className={side}><p className="mb-6 max-w-prose text-lg">Tap the heart on a watch to keep it here. Save two or more to see them side by side.</p><Link href="/products" className="btn-gold">See all watches</Link></div>;
  return (
    <>
      {watches.length > 1 && <div role="group" aria-label="Choose the view" className={`mb-8 flex ${side}`}><div className="flex rounded bg-mist p-1">{([["Photos", false], ["Compare", true]] as const).map(([t, v]) => <button key={t} type="button" aria-pressed={compare === v} onClick={() => setCompare(v)} className="min-h-11 rounded-sm px-5 font-medium aria-pressed:bg-gold-light aria-pressed:text-night">{t}</button>)}</div></div>}
      {!compare || watches.length < 2 ? <ProductGrid products={watches} /> : (
        <div className={`swap overflow-x-auto ${side}`} tabIndex={0} role="region" aria-label="Comparison">
          <table className="border-separate border-spacing-0 text-left align-top">
            <thead><tr><th scope="col" className="sticky left-0 z-10 bg-page"><span className="sr-only">Detail</span></th>
              {watches.map((p) => <th key={p.id} scope="col" className="w-44 min-w-44 pr-4 pb-5 align-top font-medium sm:w-64 sm:min-w-56 sm:pr-6"><Link href={`/products/${p.slug}`} className="group block"><span className="relative mb-3 block aspect-[4/5] overflow-hidden bg-mist"><WatchImage src={photosFor(p, p.colors[0] ?? "")[0]} alt="" sizes="256px" /></span><span className="text-lg underline-offset-4 group-hover:underline">{p.name}</span></Link></th>)}</tr></thead>
            <tbody>{ROWS.map(([t, show]) => <tr key={t} className="*:border-t *:border-line"><th scope="row" className="sticky left-0 z-10 w-28 min-w-28 bg-page py-3.5 pr-3 align-top font-normal text-ink-soft sm:w-44 sm:min-w-44">{t}</th>{watches.map((p) => <td key={p.id} className="py-3.5 pr-4 align-top sm:pr-6">{show(p) || <span className="text-ink-soft">Not given</span>}</td>)}</tr>)}
              <tr className="*:border-t *:border-line"><td className="sticky left-0 z-10 bg-page" />{watches.map((p) => <td key={p.id} className="py-3 pr-4"><button type="button" onClick={() => saved.toggle(p.id)} aria-label={`Remove ${p.name}`} className="min-h-11 underline underline-offset-4">Remove</button></td>)}</tr></tbody>
          </table>
        </div>
      )}
    </>
  );
}
