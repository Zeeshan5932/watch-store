"use client";
import { useActionState } from "react";
import { track } from "@/app/(shop)/track/actions";
import Link from "next/link";
import { formatDate } from "@/lib/shared";
import { Items, Progress } from "./order-summary";

export function TrackForm() {
  const [s, action, busy] = useActionState(track, {});
  return (
    <>
      <form action={action} className="mt-8 grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <label><span className="label">Order number</span><input className="field uppercase placeholder:normal-case" name="order_no" defaultValue={s.order_no} placeholder="WS-7K2M9QA" required maxLength={20} autoComplete="off" /></label>
        <label><span className="label">Mobile number</span><input className="field" name="phone" type="tel" defaultValue={s.phone} placeholder="0300 1234567" required maxLength={20} autoComplete="tel" /></label>
        <button className="btn-navy self-end" disabled={busy}>{busy ? "Checking…" : "Track order"}</button>
      </form>
      <div aria-live="polite" className="mt-8">
        {s.error && <p className="notice">{s.error}</p>}
        {s.found && (
          <div key={s.found.order.order_no + s.found.order.status}>
            <h2 className="text-2xl">{s.found.order.order_no}</h2>
            <p className="mb-8 text-navy-soft">Ordered {formatDate(s.found.order.created_at)}</p>
            <Progress status={s.found.order.status} />
            {s.found.order.photo_sent_at && <p className="mt-8 text-center">We sent a photo of your watch on WhatsApp, {formatDate(s.found.order.photo_sent_at)}.</p>}
            <div className="mt-10 bg-mist p-6"><Items order={s.found.order} items={s.found.items} /></div>
            {s.found.payLink && <Link href={s.found.payLink} className="btn-navy mt-5">Payment details</Link>}
          </div>
        )}
      </div>
    </>
  );
}
