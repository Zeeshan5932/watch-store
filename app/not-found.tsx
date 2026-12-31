import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Page not found", alternates: { canonical: null } };
export default function NotFound() {
  return <main className="wrap grid min-h-dvh content-center justify-items-start gap-5"><h1 className="text-4xl">This page does not exist</h1><p className="text-ink-soft">The watch may have been removed, or the link is wrong.</p><Link href="/products" className="btn-gold">See all watches</Link></main>;
}
