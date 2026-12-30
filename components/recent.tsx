"use client";
import Link from "next/link";
import { useEffect } from "react";
import { seen, useWatches } from "@/lib/lists";
import { photosFor } from "@/lib/shared";
import { Price } from "./price";
import { WatchImage } from "./watch-image";

/** Remembers this watch and shows the ones looked at before it. */
export function Recent({ id }: { id: string }) {
  const { watches } = useWatches(seen.use().filter((x) => x !== id).slice(0, 6));
  useEffect(() => { seen.first(id); }, [id]);
  if (!watches.length) return null;
  return (
    <section className="pt-24 lg:pt-32">
      <h2 className="mb-8 px-5 text-3xl sm:px-8 sm:text-4xl lg:px-12">You looked at</h2>
      <ul className="no-bar flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 sm:gap-6 sm:px-8 lg:px-12">
        {watches.map((p) => (
          <li key={p.id} className="w-36 shrink-0 snap-start sm:w-48">
            <Link href={`/products/${p.slug}`} className="group block"><span className="lit relative isolate block aspect-[4/5] overflow-hidden bg-mist"><WatchImage src={photosFor(p, p.colors[0] ?? "")[0]} alt="" sizes="192px" className="transition-transform duration-[1400ms] ease-out-soft group-hover:scale-105" /></span>
              <span className="mt-3 block font-medium underline-offset-4 group-hover:underline">{p.name}</span><span className="block text-ink-soft">{p.stock ? <Price p={p} /> : "Sold out"}</span></Link>
          </li>))}
      </ul>
    </section>
  );
}
