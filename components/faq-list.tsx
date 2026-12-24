import type { Faq } from "@/lib/faq";
export const FaqList = ({ items }: { items: Faq[] }) => (
  <div className="border-t border-line">
    {items.map((f) => (
      <details key={f.q} name="faq" className="faq border-b border-line">
        <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-medium">{f.q}
          <svg className="shrink-0 text-gold" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 12h16M12 4v16" /></svg></summary>
        <p className="max-w-prose pb-6 leading-relaxed text-navy-soft">{f.a}</p>
      </details>
    ))}
  </div>
);
