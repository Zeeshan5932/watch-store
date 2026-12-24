import type { Metadata } from "next";
import { CartLines, CartTotals } from "@/components/cart-view";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };
export default function CartPage() {
  return (
    <div className="wrap pt-32 pb-24 sm:pt-36">
      <h1 className="text-4xl sm:text-5xl">Your cart</h1>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_24rem]"><CartLines /><CartTotals className="self-start bg-mist p-6" /></div>
    </div>
  );
}
