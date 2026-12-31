"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { saved } from "@/lib/lists";
import { CATEGORIES } from "@/lib/shared";
import { CartLines, CartTotals } from "./cart-view";
import { InstallApp } from "./install-app";
import { Logo } from "./logo";
import { Heart } from "./save-button";

export const OPEN_CART = "open-cart";
const Close = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className="-mr-3 grid size-12 place-items-center">
    <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
  </button>
);

export function Header() {
  const path = usePathname(), search = useSearchParams();
  /** Marks the menu item of the page that is open. */
  const here = (href: string) => {
    const [to, category = ""] = href.split("?category=");
    return path === to && (to !== "/products" || (!search.get("sale") && (search.get("category") ?? "") === category)) ? "page" as const : undefined;
  };
  const count = useCart().reduce((n, l) => n + l.qty, 0);
  const kept = saved.use().length;
  const bag = useRef<HTMLDialogElement>(null), menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => { if (!bag.current?.open) bag.current?.showModal(); };
    window.addEventListener(OPEN_CART, open);
    return () => window.removeEventListener(OPEN_CART, open);
  }, []);
  useEffect(() => { bag.current?.close(); menu.current?.close(); }, [path]);
  const closeBag = () => bag.current?.close(), closeMenu = () => menu.current?.close();
  const link = "py-3 decoration-gold decoration-2 underline-offset-8 hover:underline aria-[current]:underline";
  return (
    <>
      <header data-clear={path === "/"} className="site-header sticky top-0 z-30 -mb-18" style={{ viewTransitionName: "site-header" }}>
        <div className="grid h-18 grid-cols-[1fr_auto_1fr] lg:grid-cols-[auto_1fr_auto] lg:gap-12 items-center px-5 sm:px-8 lg:px-12">
          <nav aria-label="Main" className="hidden justify-center gap-6 font-medium whitespace-nowrap xl:gap-8 lg:order-2 lg:flex">
            <Link href="/" aria-current={here("/")} className={link}>Home</Link>
            <Link href="/products" aria-current={here("/products")} className={link}>All watches</Link>
            {CATEGORIES.map((c) => <Link key={c.id} href={`/products?category=${c.id}`} aria-current={here(`/products?category=${c.id}`)} className={link}>{c.label}</Link>)}
          </nav>
          <button type="button" onClick={() => menu.current?.showModal()} aria-label="Open menu" className="-ml-3 grid size-12 place-items-center lg:hidden">
            <svg width="26" height="26" viewBox="0 0 26 26" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M3 9.5h20M3 16.5h20" /></svg>
          </button>
          <Link href="/" className="py-2 lg:order-1"><Logo /></Link>
          <div className="flex items-center justify-end font-medium whitespace-nowrap lg:order-3">
            <Link href="/faq" aria-current={here("/faq")} className={`${link} mr-8 hidden xl:block`}>Questions</Link>
            <Link href="/track" aria-current={here("/track")} className={`${link} mr-6 hidden lg:block`}>My orders</Link>
            <Link href="/saved" aria-label={`Saved watches, ${kept}`} className="relative grid size-11 place-items-center max-sm:-mr-1"><Heart on={false} />
              {kept > 0 && <span key={kept} className="bump absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-gold-light px-1 text-xs font-semibold text-night tabular-nums">{kept}</span>}
            </Link>
            <button type="button" onClick={() => bag.current?.showModal()} aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`} className="relative -mr-3 grid size-12 place-items-center">
              <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden><path d="M5 8h14l1 12.5H4L5 8Z" /><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" strokeLinecap="round" /></svg>
              {count > 0 && <span key={count} className="bump absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-light px-1 text-xs font-semibold text-night tabular-nums">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      <dialog ref={menu} aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) closeMenu(); }} className="drawer drawer-left fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-full max-w-md bg-band text-white">
        <div className="flex h-full flex-col overflow-y-auto px-6 pb-10">
          <div className="flex h-18 shrink-0 items-center justify-end"><Close onClick={closeMenu} label="Close menu" /></div>
          <nav aria-label="Menu" className="flex flex-1 flex-col">
            {[["/", "Home"], ["/products", "All watches"], ...CATEGORIES.map((c) => [`/products?category=${c.id}`, c.label])].map(([h, t]) => <Link key={h} href={h} onClick={closeMenu} aria-current={here(h)} className="border-b border-white/15 py-4 font-display text-3xl aria-[current]:text-gold-light">{t}</Link>)}
            <div className="mt-auto grid gap-1 pt-10 text-white/80">{[["/track", "My orders"], ["/saved", "Saved watches"], ["/faq", "Common questions"], ["/returns", "Delivery and returns"], ["/contact", "Contact"]].map(([h, t]) => <Link key={h} href={h} onClick={closeMenu} aria-current={here(h)} className="py-2 aria-[current]:text-gold-light">{t}</Link>)}<InstallApp className="mt-4" /></div>
          </nav>
        </div>
      </dialog>

      <dialog ref={bag} aria-labelledby="cart-title" onClick={(e) => { if (e.target === e.currentTarget) closeBag(); }}
        className="drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg overflow-hidden bg-page text-ink">
        <div className="flex h-full flex-col">
          <div className="flex h-18 shrink-0 items-center justify-between border-b border-line px-6 sm:px-8"><h2 id="cart-title" className="text-2xl">Your cart</h2><Close onClick={closeBag} label="Close cart" /></div>
          <div className="flex-1 overflow-y-auto px-6 sm:px-8"><CartLines onNavigate={closeBag} /></div>
          <CartTotals className="border-t border-line p-6 sm:p-8" onNavigate={closeBag} />
        </div>
      </dialog>
    </>
  );
}
