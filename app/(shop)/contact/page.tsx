import type { Metadata } from "next";
import { OpenHelper } from "@/components/helper";
import { SocialLinks } from "@/components/social";
import { getSettings } from "@/lib/products";
import { whatsappLink } from "@/lib/shared";
export const metadata: Metadata = { title: "Contact" };
export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-24 sm:pt-36">
      <h1 className="text-4xl sm:text-5xl">Contact us</h1>
      <p className="mt-5 text-lg text-ink-soft">Have your order number ready if your question is about an order.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <OpenHelper className="btn-gold">Ask the helper</OpenHelper>
        {s.whatsapp && <a className="btn-gold" href={whatsappLink(s.whatsapp, "Hello, I have a question.")} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>}
        {s.whatsapp && <a className="btn-line" href={`tel:${s.whatsapp}`}>Call {s.whatsapp}</a>}
        {s.email && <a className="btn-line" href={`mailto:${s.email}`}>{s.email}</a>}
      </div>
      <SocialLinks s={s} className="mt-8" />
      {!s.whatsapp && !s.email && <p className="mt-6">Our phone number will be here soon. We call every customer to confirm the order, so you can also ask us then.</p>}
    </div>
  );
}
