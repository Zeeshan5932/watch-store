import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Items } from "@/components/order-summary";
import { PaymentBox } from "@/components/payment-box";
import { orderByToken } from "@/lib/orders";
import { getSettings } from "@/lib/products";
import { isWallet, PAY_LABEL } from "@/lib/shared";

export const metadata: Metadata = { title: "Order received", robots: { index: false }, referrer: "no-referrer" };
export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const r = await orderByToken((await params).token);
  if (!r) notFound();
  const o = r.order, s = await getSettings();
  const pay = isWallet(o.payment_method) && !o.paid && (o.status === "pending" || o.status === "confirmed") ? o.payment_method : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-32 pb-24">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden><circle cx="32" cy="32" r="30" fill="#101827" /><path className="draw" d="M20 33l8.5 8.5L45 25" stroke="#e3c894" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <h1 className="mt-6 text-4xl">Thank you, {r.order.name.split(" ")[0]}</h1>
      <p className="mt-3 text-lg text-navy-soft">We have your order. We will call {r.order.phone} to confirm it before sending.{s.photo_promise && " Then you get a photo of your own watch on WhatsApp."}</p>
      {pay && s[`${pay}_number`] && <PaymentBox token={o.token} wallet={PAY_LABEL[pay]} name={s[`${pay}_name`]} number={s[`${pay}_number`]} total={o.total} sent={o.payment_ref} />}
      <p className="mt-8">Order number</p>
      <p className="font-display text-3xl select-all">{r.order.order_no}</p>
      <p className="mt-1 text-sm text-navy-soft">Save this number. You need it with your phone number to track the order.</p>
      <div className="mt-8 bg-mist p-6"><Items {...r} /></div>
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/products" className="btn-navy">Continue shopping</Link><Link href="/track" className="btn-line">Track order</Link></div>
    </div>
  );
}
