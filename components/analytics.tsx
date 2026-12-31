"use client";
import { Analytics } from "@vercel/analytics/next";
import { visitAddress } from "@/lib/shared";

/** Counts visits without cookies (Vercel Web Analytics). Only the website on Vercel has the script. */
export function Visits() {
  if (process.env.HOSTED_ON !== "vercel") return null;
  return <Analytics beforeSend={(e) => { const url = visitAddress(e.url); return url ? { ...e, url } : null; }} />;
}
