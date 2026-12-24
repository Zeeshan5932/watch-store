"use client";
import { startTransition, useActionState, useState } from "react";
import { sendPayment } from "@/app/(shop)/order/[token]/actions";
import { money } from "@/lib/shared";

export function PaymentBox({ token, wallet, name, number, total, sent }: { token: string; wallet: string; name: string; number: string; total: number; sent: string }) {
  const [s, run, busy] = useActionState(sendPayment, {});
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(number).then(() => setCopied(true), () => {});
  return (
    <section className="mt-8 border border-navy p-6">
      <h2 className="text-2xl">Pay with {wallet}</h2>
      <ol className="mt-4 list-decimal space-y-4 pl-5">
        <li>Send <strong className="font-semibold">{money(total)}</strong> to this {wallet} account:
          <span className="mt-2 flex flex-wrap items-center gap-x-4 bg-mist px-4 py-2"><span><span className="text-xl tabular-nums select-all">{number}</span>{name && <span className="block text-sm text-navy-soft">{name}</span>}</span>
            <button type="button" onClick={copy} className="ml-auto min-h-11 underline underline-offset-4">{copied ? "Copied" : "Copy number"}</button></span></li>
        <li>Write the transaction ID from your {wallet} message here:
          <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); }} className="mt-2 flex flex-wrap gap-3">
            <input type="hidden" name="token" value={token} />
            <input className="field min-w-40 flex-1" name="ref" defaultValue={sent} aria-label="Transaction ID" placeholder="Transaction ID" maxLength={40} required autoComplete="off" />
            <button className="btn-navy" disabled={busy}>{busy ? "Sending…" : sent ? "Change" : "Send"}</button>
          </form></li>
      </ol>
      <div aria-live="polite" className="mt-4">
        {s.error ? <p className="notice">{s.error}</p> : sent && <p className="text-ok">We have your transaction ID. We will check the payment and call you.</p>}
      </div>
    </section>
  );
}
