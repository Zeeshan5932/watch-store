"use client";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { buyLink, watchLink } from "@/lib/cart";
import { categoryLabel, LOW_STOCK, photosFor, type CardProduct } from "@/lib/shared";
import { Off, Price } from "./price";
import { SaveButton } from "./save-button";
import { Stars } from "./stars";
import { Swatches } from "./swatches";
import { WatchImage } from "./watch-image";

export function ProductCard({ p, priority, first }: { p: CardProduct; priority?: boolean; first?: string }) {
  const [color, setColor] = useState(first && p.colors.includes(first) ? first : p.colors[0] ?? "");
  const photos = photosFor(p, color);
  const sizes = "(min-width: 1024px) 25vw, 50vw";
  return (
    <article className="rise relative flex flex-col">
      <Link href={watchLink(p.slug, color === p.colors[0] ? "" : color)} className="group block">
        <ViewTransition name={`watch-${p.slug}`}>
          <div className="lit relative isolate aspect-[4/5] overflow-hidden rounded-xl bg-mist shadow-[0_10px_30px_-14px_rgb(10_26_51/.45)]">
            <WatchImage src={photos[0]} alt={color ? `${p.name}, ${color}` : p.name} sizes={sizes} priority={priority} className={`transition-transform duration-[1400ms] ease-out-soft group-hover:scale-105 ${p.stock ? "" : "opacity-60"}`} />
            {photos[1] && p.stock > 0 && (
              <span aria-hidden className="absolute inset-0 hidden opacity-0 transition-opacity duration-700 group-hover:opacity-100 [@media(hover:hover)]:block">
                <WatchImage src={photos[1]} alt="" sizes={sizes} className="scale-110 transition-transform duration-[1600ms] ease-out-soft group-hover:scale-100" />
              </span>
            )}
            <span aria-hidden className="glint glint-hover" />
            <span className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">{p.stock > 0 && <Off p={p} />}{p.stock <= LOW_STOCK && <span className="rounded-md bg-page px-2.5 py-1 text-sm font-medium">{p.stock ? `Only ${p.stock} left` : "Sold out"}</span>}</span>
          </div>
        </ViewTransition>
        <div className="pt-4 lg:pt-5">
          <div className="lg:flex lg:items-baseline lg:justify-between lg:gap-4"><h3 className="font-sans text-lg leading-snug font-medium tracking-normal underline-offset-4 group-hover:underline">{p.name}</h3><p className="text-lg font-semibold max-lg:mt-0.5 lg:text-right"><Price p={p} /></p></div>
          <p className="mt-0.5 text-sm text-ink-soft">{categoryLabel(p.category)}{p.movement && `, ${p.movement.toLowerCase()}`}{p.gift_box && ", gift box"}</p>
          {p.reviews ? <p className="mt-1"><Stars value={p.rating ?? 0} count={p.reviews} /></p> : null}
        </div>
      </Link>
      <SaveButton id={p.id} name={p.name} />
      <div className={`${p.stock ? "mt-auto" : ""} flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2`}>
        {p.colors.length > 0 && <Swatches small colors={p.colors} value={color} onChange={setColor} name={p.name} />}
        {p.stock > 0 && <Link href={buyLink(p.id, 1, color)} prefetch={false} aria-label={`Buy ${p.name} now`} className="btn-gold min-h-11 px-5 max-sm:w-full">Buy now</Link>}
      </div>
    </article>
  );
}
export const ProductGrid = ({ products, eager = 0, color }: { products: CardProduct[]; eager?: number; color?: string }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 px-5 sm:gap-x-6 sm:px-8 lg:grid-cols-4 lg:gap-y-20 lg:px-12">
    {products.map((p, i) => <ProductCard key={p.id} p={p} first={color} priority={i < eager} />)}
  </div>
);
