"use client";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { buyLink, watchLink } from "@/lib/cart";
import { categoryLabel, LOW_STOCK, money, photosFor, type Product } from "@/lib/shared";
import { Stars } from "./stars";
import { Swatches } from "./swatches";
import { WatchImage } from "./watch-image";

export function ProductCard({ p, priority, first }: { p: Product; priority?: boolean; first?: string }) {
  const [color, setColor] = useState(first && p.colors.includes(first) ? first : p.colors[0] ?? "");
  const photos = photosFor(p, color);
  const sizes = "(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw";
  return (
    <article className="rise flex flex-col">
      <Link href={watchLink(p.slug, color === p.colors[0] ? "" : color)} className="group block">
        <ViewTransition name={`watch-${p.slug}`}>
          <div className="relative aspect-[4/5] overflow-hidden rounded bg-mist">
            <WatchImage src={photos[0]} alt={color ? `${p.name}, ${color}` : p.name} sizes={sizes} priority={priority} className={`transition-transform duration-[1400ms] ease-out-soft group-hover:scale-105 ${p.stock ? "" : "opacity-60"}`} />
            {photos[1] && p.stock > 0 && (
              <span aria-hidden className="absolute inset-0 hidden opacity-0 transition-opacity duration-700 group-hover:opacity-100 [@media(hover:hover)]:block">
                <WatchImage src={photos[1]} alt="" sizes={sizes} className="scale-110 transition-transform duration-[1600ms] ease-out-soft group-hover:scale-100" />
              </span>
            )}
            {p.stock <= LOW_STOCK && <span className={`absolute top-2.5 left-2.5 rounded-sm px-2 py-1 text-sm font-medium ${p.stock ? "bg-gold-light" : "bg-white"}`}>{p.stock ? `Only ${p.stock} left` : "Sold out"}</span>}
          </div>
        </ViewTransition>
        <div className="pt-3.5">
          <h3 className="font-sans text-[1.05rem] leading-snug font-semibold underline-offset-4 group-hover:underline">{p.name}</h3>
          <p className="text-sm text-navy-soft">{categoryLabel(p.category)}{p.movement && `, ${p.movement.toLowerCase()}`}</p>
          {p.reviews ? <p className="mt-1"><Stars value={p.rating ?? 0} count={p.reviews} /></p> : null}
          <p className="mt-1.5 text-lg font-semibold tabular-nums">{money(p.price)}</p>
        </div>
      </Link>
      <div className="mt-auto pt-2">
        {p.colors.length > 0 && <Swatches small colors={p.colors} value={color} onChange={setColor} name={p.name} />}
        {p.stock > 0 && <Link href={buyLink(p.id, 1, color)} prefetch={false} aria-label={`Buy ${p.name} now`} className="mt-2 flex min-h-11 items-center justify-center rounded bg-navy font-semibold text-white transition-colors duration-300 hover:bg-[#e0b563] hover:text-navy">Buy now</Link>}
      </div>
    </article>
  );
}
export const ProductGrid = ({ products, eager = 0, color }: { products: Product[]; eager?: number; color?: string }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 px-5 sm:gap-x-5 sm:px-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-y-14 lg:px-12">
    {products.map((p, i) => <ProductCard key={p.id} p={p} first={color} priority={i < eager} />)}
  </div>
);
