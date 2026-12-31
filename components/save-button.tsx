"use client";
import { useState } from "react";
import { saved } from "@/lib/lists";

export const Heart = ({ on, size = 24 }: { on: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden><path d="M12 20.2C6 15.8 3 12.6 3 9a4.7 4.7 0 0 1 9-1.900A4.7 4.7 0 0 1 21 9c0 3.6-3 6.8-9 11.200Z" /></svg>
);
export function SaveButton({ id, name, text }: { id: string; name: string; text?: boolean }) {
  const on = saved.use().includes(id), [touched, setTouched] = useState(false);
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${name}`} onClick={() => { setTouched(true); saved.toggle(id); }}
      className={text ? "btn-line flex-1 px-4" : "absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-night/70 text-white transition-colors hover:bg-night"}>
      <span key={String(on)} className={`relative ${on ? "text-danger" : ""} ${on && touched ? "beat" : ""}`}><Heart on={on} size={text ? 22 : 21} /></span>
      {text && (on ? "Saved" : "Save")}
    </button>
  );
}
export function ShareButton({ name }: { name: string }) {
  const [done, setDone] = useState("");
  const share = async () => {
    const url = location.href.split("#")[0];
    if (navigator.share) {
      try { return await navigator.share({ title: name, url }); }
      catch (e) { if ((e as Error).name === "AbortError") return; } // closed by the customer. Anything else: copy the link instead
    }
    setDone(await navigator.clipboard.writeText(url).then(() => "Link copied", () => "Could not copy"));
    setTimeout(() => setDone(""), 2500);
  };
  return (
    <button type="button" onClick={share} className="btn-line flex-1 px-4">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3.500M8 7l4-3.500L16 7M6 11H4.500v9.500h15V11H18" /></svg>
      <span aria-live="polite">{done || "Share"}</span>
    </button>
  );
}
