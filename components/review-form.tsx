"use client";
import { Trap } from "./trap";
import { startTransition, useActionState, useState } from "react";
import { sendReview } from "@/app/(shop)/products/[slug]/actions";

export function ReviewForm({ productId }: { productId: string }) {
  const [s, run, busy] = useActionState(sendReview, {});
  const [stars, setStars] = useState(0);
  if (s.ok) return <p role="status" className="border-l-4 border-ok bg-ok/10 px-4 py-3 text-ok">Thank you. Your review is on this page now.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); }} className="relative max-w-xl space-y-5">
      <Trap />
      <input type="hidden" name="product" value={productId} />
      <fieldset>
        <legend className="label">Your rating</legend>
        <div className="-ml-2 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={`grid size-12 cursor-pointer place-items-center text-3xl leading-none has-focus-visible:outline-2 has-focus-visible:outline-gold ${n <= stars ? "text-gold" : "text-[#b9bec6]"}`}>
              <input type="radio" name="rating" required value={n} checked={stars === n} onChange={() => setStars(n)} className="sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}`} /><span aria-hidden>★</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="label">Your review</span><textarea className="field min-h-28" name="body" minLength={5} maxLength={1000} required /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Order number</span><input className="field uppercase placeholder:normal-case" name="order_no" placeholder="WS-7K2M9QA" maxLength={20} required autoComplete="off" /></label>
        <label><span className="label">Mobile number</span><input className="field" name="phone" type="tel" placeholder="0300 1234567" maxLength={20} required autoComplete="tel" /></label>
      </div>
      <p className="text-sm text-ink-soft">We use these only to check that you bought this watch. Only your first name is shown.</p>
      <div aria-live="polite">{s.error && <p className="notice">{s.error}</p>}</div>
      <button className="btn-gold" disabled={busy}>{busy ? "Sending…" : "Send review"}</button>
    </form>
  );
}
