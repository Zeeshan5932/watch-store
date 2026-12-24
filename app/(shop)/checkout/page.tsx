import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { getSettings } from "@/lib/products";
import { isUuid, payMethods } from "@/lib/shared";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
type Search = Promise<Record<string, string | string[] | undefined>>;
export default async function Checkout({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams, qty = Number(sp.qty);
  const only = typeof sp.buy === "string" && isUuid(sp.buy)
    ? { id: sp.buy, qty: Number.isInteger(qty) && qty > 0 ? qty : 1, color: String(sp.color ?? "").slice(0, 30) } : undefined;
  return <div className="wrap pt-32 pb-24 sm:pt-36"><h1 className="text-4xl sm:text-5xl">Checkout</h1><CheckoutForm methods={payMethods(await getSettings())} only={only} /></div>;
}
