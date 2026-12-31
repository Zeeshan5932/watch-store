"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Reply } from "@/lib/helper";
import { watchLink } from "@/lib/cart";
import { money } from "@/lib/shared";
import { askHelper } from "./helper-actions";
import { WatchImage } from "./watch-image";

const OPEN_HELPER = "open-helper";
type Line = { me: true; text: string } | ({ me: false; urdu?: boolean } & Reply);
const START = ["How can I pay?", "What does delivery cost?", "Where is my order?"];

export function OpenHelper({ className, children }: { className: string; children: React.ReactNode }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_HELPER))}>{children}</button>;
}

export function Helper({ under }: { /** Some men's watches cost less than this. */ under: number | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ me: false, text: "Hello! Ask in English or Roman Urdu. I can find a watch, explain payment and delivery, or check your order." }]);
  const input = useRef<HTMLInputElement>(null), log = useRef<HTMLDivElement>(null), opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_HELPER, show);
    return () => window.removeEventListener(OPEN_HELPER, show);
  }, []);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [lines, busy, open]);
  const close = () => { setOpen(false); opener.current?.focus(); };
  const ask = async (text: string) => {
    if (busy || !text.trim()) return;
    const last = lines.at(-1);
    setLines((l) => [...l, { me: true, text }]);
    setBusy(true);
    const r = await askHelper(text, last && !last.me ? last.orderNo : undefined, last && !last.me ? last.urdu : undefined).catch((): Reply => ({ text: "No connection. Please try again." }));
    setLines((l) => [...l, { me: false, ...r }]);
    setBusy(false);
  };
  if (path === "/checkout") return null;
  // On a watch page, phones have the Buy now bar at the bottom.
  const lift = /^\/products\/./.test(path) ? "bottom-34 lg:bottom-6" : "bottom-5 lg:bottom-6";
  return (
    <>
      <button ref={opener} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="helper" aria-label={open ? "Close help" : "Need help?"} title={open ? "Close help" : "Need help?"}
        className={`fixed right-4 z-30 flex size-14 items-center justify-center rounded-full bg-band text-white shadow-[0_6px_24px_rgb(0_0_0/.6)] ring-1 ring-silver/60 hover:bg-night lg:right-6 ${lift} ${open ? "max-sm:hidden" : ""}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M4 5h16v11H10l-4.500 4V16H4Z" /></svg>
      </button>
      <section id="helper" hidden={!open} aria-label="Shop helper" onKeyDown={(e) => { if (e.key === "Escape") close(); }}
        className={`helper fixed inset-x-0 bottom-0 z-40 h-[min(85dvh,620px)] flex-col overflow-hidden border border-line bg-page text-ink shadow-[0_12px_60px_rgb(0_0_0/.6)] sm:inset-x-auto sm:right-6 sm:bottom-24 sm:h-[min(70dvh,600px)] sm:w-96 sm:rounded-lg ${open ? "flex" : ""}`}>
        <header className="flex items-center justify-between bg-band py-2 pr-2 pl-5 text-white">
          <div><h2 className="font-sans text-base font-semibold">Shop helper</h2><p className="text-sm text-white/75">Automatic answers from this shop</p></div>
          <button type="button" onClick={close} aria-label="Close help" className="grid size-12 place-items-center"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg></button>
        </header>
        <div ref={log} role="log" aria-label="Conversation" className="flex-1 space-y-3 overflow-y-auto bg-mist p-4">
          {lines.map((l, i) => l.me ? <p key={i} className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-none bg-gold-light px-3.5 py-2.5 break-words text-night">{l.text}</p> : (
            <div key={i} className="max-w-[92%] space-y-2">
              <p className="w-fit rounded-lg rounded-bl-none bg-page px-3.5 py-2.5">{l.text}</p>
              {l.watches?.map((w) => (
                <Link key={w.slug} href={watchLink(w.slug, w.color)} className="flex items-center gap-3 rounded-lg bg-page p-2 hover:bg-line">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded"><WatchImage src={w.image} alt="" sizes="56px" /></span>
                  <span><span className="block font-medium">{w.name}</span><span className="text-ink-soft tabular-nums">{money(w.price)}{w.soldOut && ", sold out"}</span></span>
                </Link>
              ))}
              {l.links && <p className="flex flex-wrap gap-x-5">{l.links.map((k) => <Link key={k.href} href={k.href} {...(k.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })} className="link inline-block py-2">{k.label}</Link>)}</p>}
            </div>
          ))}
          {busy && <p className="w-fit rounded-lg bg-page px-3.5 py-2.5 text-ink-soft">Looking…</p>}
          {lines.length === 1 && <div className="flex flex-col items-start gap-2 pt-1">{[...(under ? [`Men's watches under ${under.toLocaleString("en-US")}`] : []), ...START].map((q) => <button key={q} type="button" onClick={() => ask(q)} className="min-h-11 rounded-full border border-edge bg-page px-4 text-left hover:border-gold">{q}</button>)}</div>}
        </div>
        <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); const t = input.current!.value; input.current!.value = ""; ask(t); }}>
          <input ref={input} className="field min-w-0 flex-1" aria-label="Your question" placeholder="Write your question" maxLength={300} autoComplete="off" enterKeyHint="send" />
          <button className="btn-gold min-h-12 px-5" disabled={busy}>Send</button>
        </form>
      </section>
    </>
  );
}
