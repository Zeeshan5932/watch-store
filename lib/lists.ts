"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { CardProduct } from "./shared";

// Lists of watch ids kept in this browser. Names, prices and stock always come from the server.
const EMPTY: string[] = [];
function list(key: string, max: number) {
  let ids: string[] | null = null;
  const listeners = new Set<() => void>();
  const snapshot = () => {
    if (!ids) {
      try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); ids = Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, max) : EMPTY; } catch { ids = EMPTY; }
    }
    return ids;
  };
  const save = (next: string[]) => {
    ids = next.slice(0, max);
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* still works until the tab closes */ }
    listeners.forEach((f) => f());
  };
  const subscribe = (f: () => void) => {
    const other = (e: StorageEvent) => { if (e.key === key || e.key === null) { ids = null; f(); } };
    listeners.add(f);
    window.addEventListener("storage", other);
    return () => { listeners.delete(f); window.removeEventListener("storage", other); };
  };
  return {
    /** Newest first. */
    first: (id: string) => { if (snapshot()[0] !== id) save([id, ...snapshot().filter((x) => x !== id)]); },
    toggle: (id: string) => save(snapshot().includes(id) ? snapshot().filter((x) => x !== id) : [id, ...snapshot()]),
    use: () => useSyncExternalStore(subscribe, snapshot, () => EMPTY),
  };
}
export const saved = list("watch-saved", 50), seen = list("watch-seen", 7);

/** Current details of these watches, in the same order. Watches no longer in the shop are left out. */
export function useWatches(ids: string[]) {
  const [state, setState] = useState<{ asked: string[]; found: CardProduct[] }>({ asked: EMPTY, found: [] });
  const [error, setError] = useState(false), [turn, setTurn] = useState(0);
  const missing = ids.some((id) => !state.asked.includes(id)), key = ids.join(",");
  useEffect(() => {
    if (!missing) return;
    const c = new AbortController();
    fetch(`/api/watches?ids=${key}`, { signal: c.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((found: CardProduct[]) => { setError(false); setState({ asked: key.split(","), found }); })
      .catch(() => { if (!c.signal.aborted) setError(true); });
    return () => c.abort();
  }, [key, missing, turn]);
  return { watches: ids.flatMap((id) => state.found.find((p) => p.id === id) ?? []), loading: missing && !error, error: missing && error, retry: () => { setError(false); setTurn(turn + 1); } };
}
