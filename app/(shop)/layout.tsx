import Link from "next/link";
import { Header } from "@/components/header";
import { Helper } from "@/components/helper";
import { payWays } from "@/lib/faq";
import { getSettings } from "@/lib/products";
import { CATEGORIES, collectionName, STORE_NAME, whatsappLink } from "@/lib/shared";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const a = "inline-block py-1.5 text-white/80 underline-offset-4 hover:text-white hover:underline";
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-white p-3 text-navy focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Helper />
      <footer className="bg-navy text-white">
        <div className="grid gap-12 px-5 py-20 sm:grid-cols-[2fr_1fr_1fr] sm:px-8 lg:px-12">
          <div className="max-w-sm">
            <p className="font-display text-4xl font-semibold tracking-tight">{STORE_NAME}</p>
            <p className="mt-3 text-white/80">Watches delivered across Pakistan. We call to confirm every order. Pay by {payWays(s)}.</p>
            {s.whatsapp && <a className="btn-gold mt-6" href={whatsappLink(s.whatsapp, "Hello, I have a question about a watch.")} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
          </div>
          <nav aria-label="Categories"><ul>{CATEGORIES.map((c) => <li key={c.id}><Link className={a} href={`/products?category=${c.id}`}>{collectionName(c.id)}</Link></li>)}</ul></nav>
          <nav aria-label="Help"><ul>{[["/track", "Track order"], ["/faq", "Common questions"], ["/returns", "Delivery and returns"], ["/contact", "Contact"], ["/privacy", "Privacy"]].map(([h, t]) => <li key={h}><Link className={a} href={h}>{t}</Link></li>)}</ul></nav>
        </div>
      </footer>
    </div>
  );
}
