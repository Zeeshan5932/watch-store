import { deliveryText } from "@/lib/faq";
import type { Settings } from "@/lib/shared";

/** What a customer wants to know before the first look at a price. Every line is something the shop really does. */
export function Promises({ s }: { s: Settings }) {
  const list: [string, string, string][] = [
    ["Cash on delivery", "Pay the rider at your door", "M3 7h20v12H3ZM13 10.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600M6.500 13h.01M19.500 13h.01"],
    ["We call you first", "Nothing is sent before you confirm", "M7 4h4l1.500 5-2.500 2a12 12 0 0 0 5 5l2-2.500 5 1.500v4a2 2 0 0 1-2 2A16 16 0 0 1 5 6a2 2 0 0 1 2-2Z"],
    ...(s.photo_promise ? [["See your own watch", "A WhatsApp photo before it leaves", "M3 8h5l2-3h6l2 3h5v13H3ZM13 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8"] as [string, string, string]] : []),
    ["All over Pakistan", deliveryText(s), "M2 6h13v12H2ZM15 10h5l4 4v4h-9ZM7 16.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600M19 16.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600"],
  ];
  return (
    <section aria-label="How we sell" className="bg-band text-white">
      <ul className={`grid grid-cols-2 gap-x-5 gap-y-7 px-5 py-8 sm:px-8 lg:px-12 lg:py-10 ${list.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {list.map(([title, text, d]) => (
          <li key={title} className="flex gap-4 max-sm:flex-col max-sm:gap-2.5">
            <svg width="30" height="30" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-gold-light"><path d={d} /></svg>
            <span><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-sm text-white/80">{text}</span></span>
          </li>))}
      </ul>
    </section>
  );
}
