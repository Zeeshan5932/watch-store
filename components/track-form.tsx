"use client";
import { useActionState } from "react";
import { track } from "@/app/(shop)/track/actions";

export function TrackForm() {
  const [s, action, busy] = useActionState(track, {});
  return (
    <>
      <form action={action} className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <label><span className="label">Order number</span><input className="field uppercase placeholder:normal-case" name="order_no" defaultValue={s.order_no} placeholder="WS-7K2M9QA" required maxLength={20} autoComplete="off" /></label>
        <label><span className="label">Mobile number</span><input className="field" name="phone" type="tel" defaultValue={s.phone} placeholder="0300 1234567" required maxLength={20} autoComplete="tel" /></label>
        <button className="btn-gold self-end" disabled={busy}>{busy ? "Checking…" : "Find order"}</button>
      </form>
      <div aria-live="polite" className="mt-5">{s.error && <p className="notice">{s.error}</p>}</div>
    </>
  );
}
