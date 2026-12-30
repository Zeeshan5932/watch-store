"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

// Only ids, colours and quantities are kept in the browser. Names, prices and stock always come from the server.
export type CartLine = { id: string; qty: number; color: string };
export type CartProduct = { id: string; slug: string; name: string; price: number; was: number | null; stock: number; colors: string[]; images: string[]; photo_colors: Record<string, string> };
export type CartInfo = { products: CartProduct[]; settings: { delivery_fee: number; free_delivery_over: number } };

const KEY = "watch-cart", EMPTY: CartLine[] = [];
let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();

function load(): CartLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(v)) return v.filter((l) => typeof l?.id === "string" && Number.isInteger(l.qty) && l.qty > 0).slice(0, 50).map((l) => ({ id: l.id, qty: l.qty, color: typeof l.color === "string" ? l.color : "" }));
  } catch { /* storage blocked or damaged: start with an empty cart */ }
  return EMPTY;
}
const snapshot = () => (lines ??= load());
function save(next: CartLine[]) {
  lines = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* still works until the tab closes */ }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { lines = null; f(); } };
  listeners.add(f);
  window.addEventListener("storage", other);
  return () => { listeners.delete(f); window.removeEventListener("storage", other); };
}

const same = (a: CartLine, id: string, color: string) => a.id === id && a.color === color;
/** A watch page that opens in the chosen colour. */
export const watchLink = (slug: string, color?: string) => `/products/${slug}${color ? `?${new URLSearchParams({ color })}` : ""}`;
/** Checkout for one watch only. The cart is left as it is. */
export const buyLink = (id: string, qty: number, color: string) => `/checkout?${new URLSearchParams({ buy: id, qty: String(qty), ...(color && { color }) })}`;

export const cart = {
  add(id: string, qty: number, stock: number, color: string) {
    const now = snapshot(), old = now.find((l) => same(l, id, color));
    // Two colours of one watch share its stock.
    const others = now.reduce((n, l) => n + (l.id === id && l !== old ? l.qty : 0), 0);
    const next = Math.min(stock - others, (old?.qty ?? 0) + qty);
    if (next > 0) save(old ? now.map((l) => (l === old ? { ...l, qty: next } : l)) : [...now, { id, qty: next, color }]);
  },
  set: (id: string, color: string, qty: number) => save(snapshot().map((l) => (same(l, id, color) ? { ...l, qty } : l))),
  remove: (id: string, color: string) => save(snapshot().filter((l) => !same(l, id, color))),
  clear: () => save(EMPTY),
};
export const useCart = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);
const noop = () => () => {};
/** False during server rendering, so an empty cart is not shown before the real one loads. */
export const useReady = () => useSyncExternalStore(noop, () => true, () => false);

/** Current names, prices and stock for the cart, or for one watch bought directly. */
export function useCartInfo(only?: CartLine) {
  const inCart = useCart(), items = only ? [only] : inCart;
  const ids = items.map((l) => l.id).sort().join(",");
  const [state, setState] = useState<{ ids: string; info?: CartInfo; error?: boolean }>();
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!ids) return;
    const c = new AbortController();
    fetch(`/api/cart?ids=${ids}`, { signal: c.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((info: CartInfo) => setState({ ids, info }))
      .catch(() => { if (!c.signal.aborted) setState((s) => ({ ids, info: s?.info, error: true })); });
    return () => c.abort();
  }, [ids, turn]);
  return { items, info: state?.info, error: Boolean(state?.error), fresh: state?.ids === ids, reload: useCallback(() => setTurn((t) => t + 1), []) };
}
