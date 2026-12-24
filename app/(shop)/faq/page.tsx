import type { Metadata } from "next";
import { FaqList } from "@/components/faq-list";
import { OpenHelper } from "@/components/helper";
import { faqs } from "@/lib/faq";
import { getSettings } from "@/lib/products";
export const metadata: Metadata = { title: "Common questions", description: "Ordering, payment, delivery, returns and warranty." };
export default async function FaqPage() {
  return (
    <div className="wrap grid gap-10 pt-32 pb-24 lg:grid-cols-[1fr_1.7fr] lg:gap-20 lg:pt-40">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1 className="text-5xl sm:text-6xl">Common questions</h1>
        <p className="mt-5 text-lg text-navy-soft">Ordering, payment, delivery and returns.</p>
        <OpenHelper className="btn-navy mt-7">Ask something else</OpenHelper>
      </div>
      <FaqList items={faqs(await getSettings())} />
    </div>
  );
}
