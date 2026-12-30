"use client";
import Link from "next/link";
import { cart, useCartInfo, useReady, watchLink, type CartLine } from "@/lib/cart";
import { deliveryFee, money, photosFor } from "@/lib/shared";
import { Price } from "./price";
import { WatchImage } from "./watch-image";

export function useTotals(only?: CartLine) {
  const c = useCartInfo(only);
  const lines = c.items.map((l) => {
    const p = c.info?.products.find((x) => x.id === l.id);
    const others = c.items.reduce((n, x) => n + (x !== l && x.id === l.id ? x.qty : 0), 0);
    return { ...l, p, max: (p?.stock ?? 0) - others, colorGone: Boolean(p && (p.colors.length ? !p.colors.includes(l.color) : l.color)) };
  });
  const subtotal = lines.reduce((s, l) => s + (l.p ? l.p.price * l.qty : 0), 0);
  const saved = lines.reduce((s, l) => s + (l.p?.was ? (l.p.was - l.p.price) * l.qty : 0), 0);
  const fee = c.info ? deliveryFee(subtotal, c.info.settings) : 0;
  const problem = lines.some((l) => !l.p || l.max < l.qty || l.colorGone);
  return { ...c, lines, subtotal, saved, fee, total: subtotal + fee, problem, loading: lines.length > 0 && !c.fresh };
}

export function Quantity({ qty, max, onChange, name }: { qty: number; max: number; onChange: (n: number) => void; name: string }) {
  const b = "grid size-11 place-items-center text-xl hover:bg-mist disabled:text-line disabled:hover:bg-transparent";
  return (
    <div className="inline-flex items-center border border-line" role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" className={b} onClick={() => onChange(qty - 1)} disabled={qty <= 1} aria-label="One less">−</button>
      <span className="min-w-8 text-center tabular-nums" aria-live="polite">{qty}</span>
      <button type="button" className={b} onClick={() => onChange(qty + 1)} disabled={qty >= max} aria-label="One more">+</button>
    </div>
  );
}

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const ready = useReady(), t = useTotals();
  if (!ready) return <p className="py-10 text-ink-soft">Loading your cart…</p>;
  if (!t.lines.length) {
    return (
      <div className="py-12">
        <p className="mb-5 text-lg">Your cart is empty.</p>
        <Link href="/products" onClick={onNavigate} className="btn-gold">See all watches</Link>
      </div>
    );
  }
  if (t.error) return <p className="notice my-6">Your cart could not be loaded. <button type="button" className="font-semibold underline" onClick={t.reload}>Try again</button></p>;
  if (t.loading && !t.info) return <p className="py-10 text-ink-soft">Loading your cart…</p>;
  return (
    <ul className="divide-y divide-line">
      {t.lines.map(({ id, qty, color, max, colorGone, p }) => (
        <li key={`${id}|${color}`} className="flex gap-4 py-5">
          <div className="relative aspect-[4/5] w-20 shrink-0 self-start overflow-hidden bg-mist sm:w-24">{p && <WatchImage src={photosFor(p, color)[0]} alt="" sizes="96px" />}</div>
          {p ? (
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-3">
                <Link href={watchLink(p.slug, color)} onClick={onNavigate} className="font-display text-lg leading-snug hover:underline">{p.name}</Link>
                <span className="text-right"><Price p={p} n={qty} /></span>
              </div>
              {color && <p className="text-sm text-ink-soft">{color}</p>}
              <div className="mt-3 flex items-center justify-between">
                <Quantity name={p.name} qty={qty} max={max} onChange={(n) => cart.set(id, color, Math.max(1, Math.min(n, max)))} />
                <button type="button" onClick={() => cart.remove(id, color)} className="min-h-11 px-2 text-sm underline underline-offset-4 hover:text-danger" aria-label={`Remove ${p.name}`}>Remove</button>
              </div>
              {colorGone && <p className="mt-2 text-sm text-danger">Please remove this watch and choose a colour again.</p>}
              {max < qty && <p className="mt-2 text-sm text-danger">{p.stock ? `Only ${p.stock} left. Please choose fewer.` : "This watch has sold out. Please remove it."}</p>}
            </div>
          ) : (
            <div className="flex-1"><p className="text-danger">{t.loading ? "Loading…" : "This watch is no longer available."}</p><button type="button" onClick={() => cart.remove(id, color)} className="min-h-11 text-sm underline underline-offset-4">Remove</button></div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SumRows({ subtotal, fee, total, saved = 0 }: { subtotal: number; fee: number; total: number; /** Already taken off the prices. */ saved?: number }) {
  return (
    <dl className="space-y-2 tabular-nums">
      <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      <div className="flex justify-between"><dt>Delivery</dt><dd>{fee ? money(fee) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-xl"><dt>Total</dt><dd>{money(total)}</dd></div>
      {saved > 0 && <div className="flex justify-between text-ok"><dt>You save</dt><dd>{money(saved)}</dd></div>}
    </dl>
  );
}

export function CartTotals({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const ready = useReady(), t = useTotals();
  if (!ready || !t.lines.length || !t.info) return null;
  return (
    <div className={className}>
      <SumRows {...t} />
      {t.problem || t.error || t.loading
        ? <button type="button" disabled className="btn-gold mt-5 w-full">Checkout</button>
        : <Link href="/checkout" onClick={onNavigate} className="btn-gold mt-5 w-full">Checkout</Link>}
      <p className="mt-3 text-center text-sm text-ink-soft">You pay in cash when your order arrives.</p>
    </div>
  );
}
