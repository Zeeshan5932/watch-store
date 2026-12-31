"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };
declare global { interface Window { installEvent?: InstallEvent | null } }
const CHANGED = "install-changed"; // sent by the small script in app/layout.tsx

const subscribe = (f: () => void) => { window.addEventListener(CHANGED, f); return () => window.removeEventListener(CHANGED, f); };
function way(): "button" | "iphone" | "" {
  if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "";
  if (window.installEvent) return "button";
  // iPads call themselves a Mac, but have a touch screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "iphone" : "";
}

/** Shown only where the shop can be installed and is not open as an app already. */
export function InstallApp({ className = "" }: { className?: string }) {
  const how = useSyncExternalStore(subscribe, way, () => "");
  const [help, setHelp] = useState(false);
  if (!how) return null;
  const install = async () => {
    if (how === "iphone") return setHelp(!help);
    const e = window.installEvent;
    window.installEvent = null; // the browser accepts each offer once
    await e?.prompt().catch(() => {});
    window.dispatchEvent(new Event(CHANGED));
  };
  return (
    <div className={className}>
      <button type="button" onClick={install} aria-expanded={how === "iphone" ? help : undefined} className="btn-line text-white">Install the app</button>
      {how === "iphone" && <p role="status" className="mt-3 max-w-xs text-white/80">{help && "Open this website in Safari, tap Share, then \u201cAdd to Home Screen\u201d."}</p>}
    </div>
  );
}

/** Starts public/sw.js, which shows a page of our own when there is no internet. Not during `npm run dev`. */
export function StartOffline() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => { /* the shop works without it */ });
  }, []);
  return null;
}
