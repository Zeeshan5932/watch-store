import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaidButton, PhotoSent, StatusButtons } from "@/components/admin-forms";
import { Items } from "@/components/order-summary";
import { Status } from "@/components/order-table";
import { requireAdmin } from "@/lib/auth";
import { orderById } from "@/lib/orders";
import { getSettings } from "@/lib/products";
import { formatDate, isWallet, money, NEXT_STATUS, PAY_LABEL, STORE_NAME, whatsappLink } from "@/lib/shared";
export const metadata: Metadata = { title: "Order" };
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const r = await orderById((await params).id);
  if (!r) notFound();
  const o = r.order, { photo_promise } = await getSettings();
  const watches = r.items.map((i) => `${i.product_name}${i.color && `, ${i.color}`}`).join(" and ");
  const photoText = `Hello ${o.name}, this is ${STORE_NAME}. Here is a photo of your own watch (${watches}) from order ${o.order_no}, before we send it. If anything is not right, please tell us now.`;
  return (
    <>
      <Link href="/admin/orders" className="mb-2 inline-flex min-h-11 items-center text-navy-soft underline-offset-4 hover:underline">← Orders</Link>
      <div className="flex flex-wrap items-center gap-4"><h1 className="text-3xl">{o.order_no}</h1><Status s={o.status} /></div>
      <p className="mt-1 text-navy-soft">{formatDate(o.created_at)}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-xl">Customer</h2>
          <p className="mt-3 leading-relaxed">{o.name}<br />{o.phone}<br />{o.address}<br />{o.city}</p>
          <div className="mt-4 flex flex-wrap gap-3"><a className="btn-line" href={`tel:${o.phone}`}>Call</a><a className="btn-line" target="_blank" rel="noopener noreferrer" href={whatsappLink(o.phone, `Hello ${o.name}, this is ${STORE_NAME}. Please confirm your order ${o.order_no}.`)}>WhatsApp</a></div>
          {isWallet(o.payment_method) && (
            <section className="mt-10"><h2 className="text-xl">{PAY_LABEL[o.payment_method]} payment</h2>
              <p className="mt-3">{o.payment_ref ? <>Transaction ID: <strong className="font-semibold break-all select-all">{o.payment_ref}</strong></> : "The customer has not sent a transaction ID yet."}</p>
              {o.paid ? <p className="mt-1 text-ok">Payment received.{(o.status === "cancelled" || o.status === "returned") && " Send the money back to the customer yourself."}</p>
                : (o.status === "pending" || o.status === "confirmed") && <><p className="mt-1 text-navy-soft">Check that {money(o.total)} arrived in your {PAY_LABEL[o.payment_method]} account before you press this. A transaction ID alone is not proof.</p><PaidButton id={o.id} /></>}
            </section>
          )}
          {(o.photo_sent_at || (photo_promise && o.status === "confirmed")) && (
            <section className="mt-10"><h2 className="text-xl">Photo before sending</h2>
              {o.photo_sent_at ? <p className="mt-3 text-ok">Photo sent, {formatDate(o.photo_sent_at)}</p> : (
                <ol className="mt-3 list-decimal space-y-1 pl-5"><li>Take a clear photo of the watch you will pack.</li><li>Open WhatsApp. The message is already written, so add the photo and send it.</li><li>Come back and press &quot;I sent the photo&quot;.</li></ol>)}
              {o.status === "confirmed" && <div className="mt-4 flex flex-wrap items-start gap-3">{!o.photo_sent_at && <a className="btn-line" target="_blank" rel="noopener noreferrer" href={whatsappLink(o.phone, photoText)}>Open WhatsApp</a>}<PhotoSent key={String(o.photo_sent_at)} id={o.id} sent={Boolean(o.photo_sent_at)} /></div>}
            </section>
          )}
          <h2 className="mt-10 mb-3 text-xl">Next step</h2>
          {o.status === "confirmed" && photo_promise && !o.photo_sent_at && <p className="mb-4 text-gold-ink">The customer is waiting for the photo. Send it before you ship.</p>}
          {o.status === "pending" && <p className="mb-4 text-navy-soft">Call the customer before you confirm.</p>}
          {NEXT_STATUS[o.status].length ? <StatusButtons key={`${o.status}${o.paid}`} id={o.id} next={NEXT_STATUS[o.status]} /> : <p className="text-navy-soft">This order is closed. The watches went back into stock.</p>}
        </div>
        <div className="self-start bg-mist p-5 sm:p-6"><h2 className="mb-4 text-xl">Watches</h2><Items {...r} /></div>
      </div>
    </>
  );
}
