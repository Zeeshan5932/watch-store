import type { Metadata } from "next";
import Link from "next/link";
import { Items, Progress } from "@/components/order-summary";
import { TrackForm } from "@/components/track-form";
import { myOrders } from "@/lib/my-orders";
import { formatDate, money, STATUS_LABEL, STATUS_NOTE } from "@/lib/shared";
import { clearList } from "./actions";
export const metadata: Metadata = { title: "My orders" };
export default async function MyOrders() {
  const orders = await myOrders();
  return (
    <div className="wrap pt-32 pb-24 sm:pt-36"><div className="max-w-3xl">
      <h1 className="text-4xl sm:text-5xl">My orders</h1>
      {orders.length ? (
        <>
          <ul className="mt-10 space-y-6">{orders.map(({ order: o, items }) => (
            <li key={o.id} id={o.order_no} className="scroll-mt-24 border border-line p-5 target:border-gold sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-2xl">{o.order_no}</h2><p className="text-ink-soft">{formatDate(o.created_at)}</p></div>
              <p className="mt-2">{items.map((i) => `${i.product_name}${i.color && `, ${i.color}`} × ${i.quantity}`).join("; ")}. <span className="whitespace-nowrap tabular-nums">{money(o.total)}</span></p>
              <div className="mt-7"><Progress status={o.status} /></div>
              <p className="mt-6"><span className="font-semibold">{STATUS_LABEL[o.status]}.</span> {STATUS_NOTE[o.status][0]}</p>
              {o.status === "confirmed" && o.photo_sent_at && <p className="mt-1 text-ink-soft">We sent a photo of your watch on WhatsApp, {formatDate(o.photo_sent_at)}.</p>}
              <details className="mt-3"><summary className="link inline-flex min-h-11 list-none items-center">Prices and total</summary><div className="mt-3 bg-mist p-5"><Items order={o} items={items} /></div></details>
            </li>))}
          </ul>
          <form action={clearList} className="mt-4"><button className="min-h-11 text-sm text-ink-soft underline underline-offset-4">Remove this list from this device</button><span className="block text-sm text-ink-soft">Your orders stay with us. You can find them again below.</span></form>
        </>
      ) : <p className="mt-6 max-w-prose text-lg text-ink-soft">Every order you place on this device appears here, with its status. Nothing here yet. <Link href="/products" className="link text-ink">See all watches</Link></p>}
      <section className="mt-16"><h2 className="text-2xl">Ordered on another device?</h2><TrackForm /></section>
    </div></div>
  );
}
