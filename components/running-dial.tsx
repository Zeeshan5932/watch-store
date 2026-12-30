"use client";
import { useState, useSyncExternalStore } from "react";

const none = () => () => {};
/** A small clock with the real time in Pakistan. The second hand moves the way that kind of watch really moves. */
export function RunningDial({ kind }: { kind: "automatic" | "quartz" }) {
  const ready = useSyncExternalStore(none, () => true, () => false);
  return <Face key={String(ready)} kind={kind} live={ready} />;
}
function Face({ kind, live }: { kind: "automatic" | "quartz"; live: boolean }) {
  // Until the page is running in the browser it shows ten past ten, like watches in a shop window.
  const [now] = useState(() => (live ? (Date.now() / 1000 + 5 * 3600) % 43200 : 36600));
  const hand = (turn: number) => ({ rotate: `${((now % turn) / turn) * 360}deg`, animationDuration: `${turn}s`, animationDelay: `${-(now % turn)}s` });
  const gold = kind === "automatic";
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className="size-24 shrink-0 sm:size-28">
      <defs><linearGradient id={`rim-${kind}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={gold ? "#f4deb0" : "#f3f5f8"} /><stop offset=".5" stopColor={gold ? "#8d6528" : "#767e8c"} /><stop offset="1" stopColor={gold ? "#e2bd7c" : "#cfd4dc"} /></linearGradient>
        <radialGradient id={`dial-${kind}`} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#2f2b24" /><stop offset="1" stopColor="#070707" /></radialGradient></defs>
      <circle r="49" fill={`url(#rim-${kind})`} /><circle r="43.5" fill={`url(#dial-${kind})`} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? "M0-39V-35" : "M0-39V-31"} transform={`rotate(${i * 30})`} stroke="#fff" strokeWidth={i % 3 ? 1 : 2.2} />)}
      <g stroke="#fff" strokeLinecap="round"><path d="M0 5V-20" strokeWidth="3" className="hand" style={hand(43200)} /><path d="M0 6V-31" strokeWidth="2" className="hand" style={hand(3600)} /></g>
      <path d="M0 10V-35" stroke="#e2c27d" strokeWidth="1" className={`hand ${gold ? "hand-sweep" : "hand-tick"}`} style={hand(60)} /><circle r="2.2" fill="#e2c27d" />
    </svg>
  );
}
