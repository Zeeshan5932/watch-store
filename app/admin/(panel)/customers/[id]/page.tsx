import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerCard, DeleteNote, NoteForm } from "@/components/admin-forms";
import { OrderTable } from "@/components/order-table";
import { can } from "@/lib/access";
import { requireAccess } from "@/lib/auth";
import { customerById, customerNotes, customerOrders, LABELS, lastDelivered } from "@/lib/customers";
import { getSettings } from "@/lib/products";
import { formatDate, formatDay, money, STORE_NAME, whatsappLink } from "@/lib/shared";
import { finishFollowUp } from "../../../actions";
export const metadata: Metadata = { title: "Customer" };
export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess("customers"), edit = can(user, "customers_edit");
  const c = await customerById((await params).id);
  if (!c) notFound();
  const [orders, notes, watch, s] = await Promise.all([customerOrders(c.phone), customerNotes(c.phone), lastDelivered(c.phone), getSettings()]);
  const live = process.env.SITE_URL ?? "", site = live.includes("localhost") ? "" : live, hello = `Hello ${c.name}, this is ${STORE_NAME}.`;
  const messages: [string, string][] = [
    ["Just say hello", hello],
    ...(watch ? [["Ask for a review", `${hello} We hope you enjoy your ${watch.name}. Would you write a short review? You need your order number and this mobile number.${site ? ` ${site}/products/${watch.slug}` : ""}`] as [string, string]] : []),
    ...(c.delivered ? [["Tell about new watches", `${hello} Thank you for buying from us. We have new watches in the shop.${site ? ` ${site}/products` : ""} Tell us if you would like photos.`] as [string, string]] : []),
  ];
  return (
    <>
      <Link href="/admin/customers" className="mb-2 inline-flex min-h-11 items-center text-ink-soft underline-offset-4 hover:underline">← Customers</Link>
      <h1 className="text-3xl break-words">{c.name}</h1>
      <p className="mt-1 text-ink-soft">Customer since {formatDay(c.first)}{c.label && <span className={`ml-3 font-medium ${c.label === "vip" ? "text-gold-ink" : "text-danger"}`}>{LABELS[c.label]}</span>}</p>
      {c.due && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-gold bg-mist px-4 py-3"><p>Contact this customer now{c.follow_up_about && <>: <strong className="font-semibold">{c.follow_up_about}</strong></>}</p>{edit && <form action={finishFollowUp}><input type="hidden" name="id" value={c.id} /><button className="btn-line">Done</button></form>}</div>}
      <dl className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        {[["Orders", c.orders], ["Delivered", c.delivered], ["Returned", c.back], ["Delivered sales", money(c.spent)]].map(([k, v]) => <div key={k} className="bg-page p-4 sm:p-5"><dt className="text-ink-soft">{k}</dt><dd className="mt-1 text-2xl whitespace-nowrap tabular-nums">{v}</dd></div>)}
      </dl>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <section><h2 className="text-xl">Orders</h2><OrderTable orders={orders} photos={s.photo_promise} links={can(user, "orders")} /></section>
          <section className="mt-10"><h2 className="text-xl">Notes</h2>
            <p className="mt-1 text-ink-soft">Only people with access to Customers see these. The customer does not.</p>
            {edit && <NoteForm key={notes[0]?.id} id={c.id} />}
            <ul className="mt-6">{notes.map((n) => <li key={n.id} className="border-t border-line py-4"><p className="break-words whitespace-pre-wrap">{n.body}</p><p className="mt-1 flex items-center justify-between text-sm text-ink-soft">{formatDate(n.created_at)}{user.role === "owner" && <DeleteNote id={n.id} />}</p></li>)}</ul>
          </section>
        </div>
        <div className="space-y-10">
          <section><h2 className="text-xl">Contact</h2>
            <p className="mt-3 leading-relaxed break-words">{c.phone}<br />{c.address}<br />{c.city}</p>
            <a className="btn-line mt-4" href={`tel:${c.phone}`}>Call</a>
            <h3 className="mt-6 font-medium">WhatsApp</h3>
            <p className="text-sm text-ink-soft">Opens with the message written. You can change it before you send it.</p>
            <ul className="mt-2">{messages.map(([t, m]) => <li key={t}><a className="link inline-flex min-h-11 items-center" target="_blank" rel="noopener noreferrer" href={whatsappLink(c.phone, m)}>{t}</a></li>)}</ul>
          </section>
          {edit && <section><h2 className="text-xl">Label and reminder</h2><CustomerCard key={`${c.label}${c.follow_up}${c.follow_up_about}`} id={c.id} label={c.label} day={c.follow_up ?? ""} about={c.follow_up_about} /></section>}
        </div>
      </div>
    </>
  );
}
