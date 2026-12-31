import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Items, Progress } from "@/components/order-summary";
import { orderByToken } from "@/lib/orders";
import { getSettings } from "@/lib/products";
import { STATUS_LABEL, STATUS_NOTE } from "@/lib/shared";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, alternates: { canonical: null }, referrer: "no-referrer" };
export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const r = await orderByToken((await params).token);
  if (!r) notFound();
  const o = r.order, s = await getSettings(), first = o.status === "pending";
  return (
    <div className="wrap pt-32 pb-24"><div className="max-w-xl">
      {first && <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden className="mb-6"><circle cx="32" cy="32" r="30" fill="#e2c27d" /><path className="draw" d="M20 33l8.5 8.5L45 25" stroke="#070707" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      <h1 className="text-4xl">{first ? `Thank you, ${o.name.split(" ")[0]}` : STATUS_LABEL[o.status]}</h1>
      <p className="mt-3 text-lg text-ink-soft">{first ? <>We have your order. We will call {o.phone} to confirm it before sending.{s.photo_promise && " Then you get a photo of your own watch on WhatsApp."}</> : STATUS_NOTE[o.status][0]}</p>
      <p className="mt-8">Order number</p>
      <p className="font-display text-3xl select-all">{o.order_no}</p>
      <div className="mt-8"><Progress status={o.status} /></div>
      <p className="mt-8 text-ink-soft">You find this order any time under <Link href="/track" className="link text-ink">My orders</Link> on this device. On another device you need the order number and your mobile number.</p>
      <div className="mt-8 bg-mist p-6"><Items {...r} /></div>
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/track" className="btn-gold">My orders</Link><Link href="/products" className="btn-line">Continue shopping</Link></div>
    </div></div>
  );
}
