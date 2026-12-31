import Link from "next/link";
import { Visits } from "@/components/analytics";
import { Header } from "@/components/header";
import { Helper } from "@/components/helper";
import { InstallApp, StartOffline } from "@/components/install-app";
import { Logo } from "@/components/logo";
import { SocialLinks } from "@/components/social";
import type { Metadata } from "next";
import { getSettings, menBudget } from "@/lib/products";
import { CATEGORIES, collectionName, saleText, whatsappLink } from "@/lib/shared";

export const dynamic = "force-dynamic";
/** Each page names its own address, so search engines do not count one page twice. */
export const metadata: Metadata = { alternates: { canonical: "./" } };

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, under] = await Promise.all([getSettings(), menBudget()]);
  const a = "inline-block py-1.5 text-white/80 underline-offset-4 hover:text-white hover:underline";
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-page p-3 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      {s.sale_on && <Link href="/products?sale=1" className="block bg-gold-light px-5 py-2.5 text-center font-medium text-night hover:underline">{s.sale_name && `${s.sale_name}: `}{saleText(s)}</Link>}
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Helper under={under} />
      <StartOffline />
      <Visits />
      <footer className="bg-night text-white">
        <div className="grid gap-12 px-5 py-16 lg:py-20 sm:grid-cols-[2fr_1fr_1fr] sm:px-8 lg:px-12">
          <div className="max-w-sm">
            <p><Logo full /></p>
            <p className="mt-6 text-white/80">Watches delivered across Pakistan. We call to confirm every order. Pay by cash on delivery.</p>
            {s.whatsapp && <a className="btn-gold mt-6" href={whatsappLink(s.whatsapp, "Hello, I have a question about a watch.")} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
            <SocialLinks s={s} className="mt-6" />
            <InstallApp className="mt-6" />
          </div>
          <nav aria-label="Categories"><ul>{CATEGORIES.map((c) => <li key={c.id}><Link className={a} href={`/products?category=${c.id}`}>{collectionName(c.id)}</Link></li>)}</ul></nav>
          <nav aria-label="Help"><ul>{[["/track", "My orders"], ["/faq", "Common questions"], ["/returns", "Delivery and returns"], ["/contact", "Contact"], ["/privacy", "Privacy"]].map(([h, t]) => <li key={h}><Link className={a} href={h}>{t}</Link></li>)}</ul></nav>
        </div>
      </footer>
    </div>
  );
}
