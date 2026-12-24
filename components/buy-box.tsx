"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buyLink, cart, useCart } from "@/lib/cart";
import { money } from "@/lib/shared";
import { Quantity } from "./cart-view";
import { OPEN_CART } from "./header";
import { useColour } from "./colour";
import { Swatches } from "./swatches";

export function BuyBox({ id, name, price, stock, colors, noPhoto }: { id: string; name: string; price: number; stock: number; colors: string[]; /** Colours without a photo of their own. */ noPhoto: string[] }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [color, setColor] = useColour();
  const left = stock - useCart().reduce((n, l) => n + (l.id === id ? l.qty : 0), 0);
  const pick = colors.length > 0 && (
    <div className="mb-5"><p aria-live="polite">Colour: <span className="text-navy-soft">{color}</span></p><div className="-ml-1 mt-1"><Swatches colors={colors} value={color} onChange={setColor} name={name} /></div>
      {noPhoto.includes(color) && <p className="mt-1 text-sm text-navy-soft">The photos show another colour.</p>}</div>
  );
  if (stock === 0) return <>{pick}<button type="button" disabled className="btn-navy w-full sm:w-auto sm:px-14">Sold out</button></>;
  const n = Math.max(1, Math.min(qty, stock));
  const add = () => {
    if (left > 0) { cart.add(id, n, stock, color); setQty(1); }
    window.dispatchEvent(new Event(OPEN_CART));
  };
  const buy = () => router.push(buyLink(id, n, color));
  const text = left > 0 ? "Add to cart" : "All in your cart";
  return (
    <>
      {pick}
      <Quantity name={name} qty={n} max={stock} onChange={setQty} />
      <div className="mt-4 hidden gap-3 lg:flex">
        <button type="button" onClick={buy} className="btn-navy flex-1 px-4">Buy now</button>
        <button type="button" onClick={add} className="btn-line flex-1 px-4">{text}</button>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-5 pt-2 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <p className="mb-2 flex justify-between text-sm"><span className="text-navy-soft">{color}</span><span className="tabular-nums">{money(price * n)}</span></p>
        <div className="flex gap-3"><button type="button" onClick={add} className="btn-line flex-1 px-3">{text}</button><button type="button" onClick={buy} className="btn-navy flex-1 px-3">Buy now</button></div>
      </div>
    </>
  );
}
