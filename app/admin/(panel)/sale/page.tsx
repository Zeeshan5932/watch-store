import type { Metadata } from "next";
import Link from "next/link";
import { SaleForm } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { getSettings, onSale } from "@/lib/products";
import { formatDay, money, percentOff, saleText } from "@/lib/shared";
import { endSale } from "../../actions";
export const metadata: Metadata = { title: "Sale" };
export default async function SalePage() {
  await requireAdmin();
  const [s, list] = await Promise.all([getSettings(), onSale()]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const state = s.sale_on ? `On now: ${saleText(s)}.` : !s.sale_percent ? "No sale is running." : s.sale_starts && s.sale_starts > today ? `Starts on ${formatDay(`${s.sale_starts}T12:00:00Z`)}: ${saleText(s)}.` : "The last sale is over. Prices are normal again.";
  return (
    <>
      <h1 className="text-3xl">Sale</h1>
      <div className={`mt-6 flex max-w-xl flex-wrap items-center justify-between gap-4 border-l-4 px-4 py-3 ${s.sale_on ? "border-ok bg-ok/10" : "border-line bg-mist"}`}><p role="status">{state}</p>{s.sale_percent > 0 && <form action={endSale}><button className="btn-line bg-page">{s.sale_on ? "End sale now" : "Remove sale"}</button></form>}</div>
      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <SaleForm key={`${s.sale_percent}${s.sale_name}${s.sale_category}${s.sale_starts}${s.sale_ends}`} s={s} />
        <section><h2 className="text-xl">Watches with a lower price now</h2>
          {list.length ? (
            <table className="mt-3 w-full text-left">
              <thead className="border-b border-line text-sm text-ink-soft"><tr><th className="py-2 pr-4 font-medium">Watch</th><th className="py-2 pr-4 text-right font-medium">Normal</th><th className="py-2 pr-4 text-right font-medium">Now</th><th className="py-2 text-right font-medium">Off</th></tr></thead>
              <tbody>{list.map((p) => <tr key={p.id} className="border-b border-line tabular-nums"><td className="py-3 pr-4"><Link href={`/admin/products/${p.id}`} className="hover:underline">{p.name}</Link></td><td className="py-3 pr-4 text-right whitespace-nowrap text-ink-soft">{money(p.was!)}</td><td className="py-3 pr-4 text-right whitespace-nowrap">{money(p.price)}</td><td className="py-3 text-right">{percentOff(p)}%</td></tr>)}</tbody>
            </table>
          ) : <p className="mt-3 text-ink-soft">None. All watches have their normal price.</p>}
          <p className="mt-4 text-sm text-ink-soft">To lower one watch only, open it under Watches and fill in &quot;Sale price&quot;. If a watch has both, the customer pays the lower price.</p>
        </section>
      </div>
    </>
  );
}
