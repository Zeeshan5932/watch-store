"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { submitOrder } from "@/app/(shop)/checkout/actions";
import { cart, useReady, type CartLine } from "@/lib/cart";
import { checkCustomer, type CustomerFields, type FieldErrors } from "@/lib/shared";
import { SumRows, useTotals } from "./cart-view";
import { Price } from "./price";
import { Trap } from "./trap";

const FIELDS = [
  { name: "name", label: "Full name", autoComplete: "name", max: 80 },
  { name: "phone", label: "Mobile number", autoComplete: "tel", type: "tel", placeholder: "0300 1234567", max: 20, hint: "We call this number to confirm your order." },
  { name: "address", label: "Address", autoComplete: "street-address", placeholder: "House, street, area", max: 300 },
  { name: "city", label: "City", autoComplete: "address-level2", max: 60 },
] as const;

export function CheckoutForm({ only }: { only?: CartLine }) {
  const ready = useReady(), t = useTotals(only), router = useRouter();
  const [busy, start] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [bad, setBad] = useState<FieldErrors>({});
  const key = useRef<string>(undefined);

  if (!ready || done) return <p className="py-10 text-ink-soft" role="status">{done ? "Order placed. Opening your order…" : "Loading your cart…"}</p>;
  if (!t.lines.length) return <div className="py-10"><p className="mb-5 text-lg">Your cart is empty, so there is nothing to check out.</p><Link href="/products" className="btn-gold">See all watches</Link></div>;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget, d = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const values: CustomerFields = { name: d.name, phone: d.phone, address: d.address, city: d.city };
    const goToFirst = (e: FieldErrors) => { const f = FIELDS.find((f) => e[f.name]); if (f) (form.elements.namedItem(f.name) as HTMLElement | null)?.focus(); };
    const wrong = checkCustomer(values);
    if (Object.keys(wrong).length) { setBad(wrong); setError("Please correct the marked fields."); goToFirst(wrong); return; }
    setError(undefined); setBad({});
    // One key per try. It is kept after a lost connection, so trying again cannot order twice.
    key.current ??= newKey();
    start(async () => {
      try {
        const r = await submitOrder({ ...values, items: t.items, expectedTotal: t.total, requestKey: key.current! }, d.leave_empty);
        if ("token" in r) { setDone(true); if (!only) cart.clear(); router.replace(`/order/${r.token}`); return; }
        key.current = undefined;
        setError(r.error); setBad(r.fields ?? {}); t.reload();
        goToFirst(r.fields ?? {});
      } catch { setError("Connection problem. Check your internet and press Place order again."); }
    });
  };

  // Leaving a field checks it, but an empty one is only marked when the order is placed.
  const check = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.currentTarget as { name: keyof FieldErrors; value: string };
    if (value.trim()) setBad((b) => ({ ...b, [name]: checkCustomer({ name: "", phone: "", address: "", city: "", [name]: value })[name] }));
  };
  return (
    <form onSubmit={submit} noValidate className="relative mt-8 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <Trap />
      <div className="space-y-5">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label className="label" htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} className="field" type={"type" in f ? f.type : "text"} autoComplete={f.autoComplete} placeholder={"placeholder" in f ? f.placeholder : undefined}
              maxLength={f.max} required onBlur={check} aria-invalid={Boolean(bad[f.name])} aria-describedby={`${f.name}-help`} onChange={() => bad[f.name] && setBad({ ...bad, [f.name]: undefined })} />
            <p id={`${f.name}-help`} className={`mt-1.5 text-sm ${bad[f.name] ? "text-danger" : "text-ink-soft"}`} aria-live="polite">{bad[f.name] ?? ("hint" in f ? f.hint : "")}</p>
          </div>
        ))}
        <p className="border border-edge bg-mist px-4 py-3.5"><span className="font-medium">Cash on delivery</span><span className="block text-sm text-ink-soft">Pay the rider when your order arrives.</span></p>
      </div>
      <div className="self-start bg-mist p-6">
        <h2 className="text-xl">Your order</h2>
        <ul className="my-4 space-y-2 border-b border-line pb-4">
          {t.lines.map((l) => <li key={`${l.id}|${l.color}`} className="flex justify-between gap-4"><span>{l.p?.name ?? (t.loading ? "Loading…" : "No longer available")}{l.color && `, ${l.color}`} × {l.qty}</span><span className="text-right">{l.p && <Price p={l.p} n={l.qty} />}</span></li>)}
        </ul>
        {t.info && <SumRows {...t} />}
        {error && <p className="notice mt-5" role="alert">{error}</p>}
        {t.error && <p className="notice mt-5" role="alert">Your cart could not be loaded. <button type="button" onClick={t.reload} className="font-semibold underline">Try again</button></p>}
        {t.problem && !t.loading && t.info && <p className="notice mt-5">{only ? <>This watch is not available in that number or colour. <Link href="/products" className="font-semibold underline">See all watches</Link></> : <>A watch in your cart has changed. <Link href="/cart" className="font-semibold underline">Check your cart</Link></>}</p>}
        <button className="btn-gold mt-5 w-full" disabled={busy || !t.info || t.problem || t.loading}>{busy ? "Placing order…" : "Place order"}</button>
        <p className="mt-3 text-sm text-ink-soft">We use your details only for your orders with us. <Link href="/privacy" className="underline underline-offset-4">Privacy</Link></p>
      </div>
    </form>
  );
}
function newKey() {
  // crypto.randomUUID needs https; this also works on a phone opening the site over local wifi.
  const b = crypto.getRandomValues(new Uint8Array(16));
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
