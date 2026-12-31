"use client";
import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import { CATEGORIES } from "@/lib/shared";

/** A normal GET form, so every search has its own link that can be shared. */
export function ShopFilters({ f, total, sale }: { f: Record<string, string | undefined>; total: number; /** Some watches cost less now. */ sale: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const line = "min-h-12 border-b border-line bg-transparent focus:border-ink focus:outline-none focus-visible:outline-2";
  const tab = "border-b-2 border-transparent py-5 text-lg font-medium whitespace-nowrap text-ink-soft hover:text-ink aria-[current]:border-gold aria-[current]:text-ink";
  /** Another category keeps the search, the prices and the order. */
  const to = (page: Record<string, string>, keep = ["q", "color", "min", "max", "sort"]) => {
    const p = new URLSearchParams({ ...page, ...Object.fromEntries(keep.flatMap((k) => (f[k] && f[k] !== "newest" ? [[k, f[k]]] : []))) }).toString();
    return p ? `/products?${p}` : "/products";
  };
  const here: Record<string, string> = { ...(f.category && { category: f.category }), ...(f.sale && { sale: "1" }) };
  const price = { inputMode: "numeric", pattern: "\\s*([Rr][Ss]\\.?)?[0-9,\\s]*", title: "Write the price in rupees, for example 20,000", maxLength: 13 } as const;
  return (
    <div className="px-5 sm:px-8 lg:px-12">
      <nav aria-label="Category" className="no-bar -mx-5 flex gap-8 overflow-x-auto border-b border-line px-5 sm:mx-0 sm:px-0">
        {[{ id: "", label: "All" }, ...CATEGORIES].map((c) => (
          <Link key={c.id} href={to(c.id ? { category: c.id } : {})} aria-current={!f.sale && (f.category ?? "") === c.id ? "page" : undefined} className={tab}>{c.label}</Link>
        ))}
        {(sale || f.sale) && <Link href={to({ sale: "1" })} aria-current={f.sale ? "page" : undefined} className={tab}>Sale</Link>}
      </nav>
      <Form ref={form} action="/products" className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
        {f.sale && <input type="hidden" name="sale" value="1" />}
        {f.category && <input type="hidden" name="category" value={f.category} />}
        {f.color && <label className="flex min-h-12 items-center gap-2"><input type="checkbox" name="color" value={f.color} defaultChecked className="size-5 accent-gold" />{f.color} only</label>}
        <input className={`${line} w-full sm:w-64`} type="search" name="q" defaultValue={f.q} placeholder="Search watches" aria-label="Search watches" maxLength={80} />
        <span className="flex items-center gap-3 text-ink-soft">Rs
          <input className={`${line} w-20 text-ink`} name="min" {...price} defaultValue={f.min} placeholder="From" aria-label="Lowest price in rupees" />
          <input className={`${line} w-20 text-ink`} name="max" {...price} defaultValue={f.max} placeholder="To" aria-label="Highest price in rupees" /></span>
        <button className="min-h-12 underline decoration-gold decoration-2 underline-offset-4">Apply</button>
        {(f.q || f.color || f.min || f.max) && <Link href={to(here, ["sort"])} className="inline-flex min-h-12 items-center text-ink-soft underline underline-offset-4 hover:text-ink">Clear filters</Link>}
        <span className="flex w-full items-center justify-between gap-6 sm:ml-auto sm:w-auto">
          <span role="status" className="text-ink-soft">{total} {total === 1 ? "watch" : "watches"}</span>
          <select className={line} name="sort" defaultValue={f.sort ?? "newest"} aria-label="Sort by" onChange={() => form.current?.requestSubmit()}><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>
        </span>
      </Form>
    </div>
  );
}
