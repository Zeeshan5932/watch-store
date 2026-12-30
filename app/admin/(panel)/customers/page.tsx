import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { requireAccess } from "@/lib/auth";
import { CUSTOMER_LISTS, CUSTOMER_PAGE, customerCounts, LABELS, listCustomers, type CustomerList } from "@/lib/customers";
import { formatDay, money } from "@/lib/shared";
export const metadata: Metadata = { title: "Customers" };
export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAccess("customers");
  const sp = await searchParams, q = String(sp.q ?? "").trim().slice(0, 80), page = Math.max(1, Math.min(9999, parseInt(String(sp.page)) || 1));
  const show = Object.hasOwn(CUSTOMER_LISTS, String(sp.show)) ? (sp.show as CustomerList) : "all";
  const [rows, n] = await Promise.all([listCustomers({ q, show, page }), customerCounts()]);
  const total = rows[0]?.total ?? 0, link = (p: number) => `/admin/customers?${new URLSearchParams({ q, show, page: String(p) })}`;
  return (
    <>
      <h1 className="text-3xl">Customers</h1>
      <p className="mt-2 max-w-prose text-ink-soft">Everyone who orders is added here automatically. One mobile number is one customer.</p>
      <nav aria-label="Customer lists" className="no-bar mt-4 flex gap-6 overflow-x-auto border-b border-line">{(Object.keys(CUSTOMER_LISTS) as CustomerList[]).map((k) => <Link key={k} href={`/admin/customers?${new URLSearchParams({ q, show: k })}`} aria-current={show === k ? "page" : undefined} className="border-b-2 border-transparent py-3 whitespace-nowrap aria-[current]:border-gold aria-[current]:font-medium">{CUSTOMER_LISTS[k]} <span className="text-sm text-ink-soft tabular-nums">{n[k]}</span></Link>)}</nav>
      <Form action="/admin/customers" className="mt-5 flex max-w-lg gap-3"><input type="hidden" name="show" value={show} /><input className="field" type="search" name="q" defaultValue={q} aria-label="Search customers" placeholder="Name, phone or city" maxLength={80} /><button className="btn-line">Search</button></Form>
      {rows.length ? (
        <ul className="mt-4">
          {rows.map((c) => (
            <li key={c.id} className="relative grid grid-cols-[1fr_auto] gap-x-5 gap-y-2 border-b border-line py-4 hover:bg-mist md:grid-cols-[1.4fr_1fr_8rem_8rem]">
              <span className="min-w-0"><Link href={`/admin/customers/${c.id}`} className="font-medium break-words after:absolute after:inset-0">{c.name}</Link>{c.label && <span className={`ml-2 text-sm font-medium ${c.label === "vip" ? "text-gold-ink" : "text-danger"}`}>{LABELS[c.label]}</span>}<br /><span className="text-sm text-ink-soft">{c.phone}, {c.city}</span></span>
              <span className="text-sm text-ink-soft max-md:order-3">{c.follow_up ? <span className={c.due ? "text-danger" : "text-ink"}>{c.due ? "Follow up now" : `Follow up ${formatDay(c.follow_up)}`}{c.follow_up_about && <span className="block break-words text-ink-soft">{c.follow_up_about}</span>}</span> : `Last order ${formatDay(c.last)}`}</span>
              <span className="tabular-nums max-md:order-4 max-md:text-right">{c.orders} {c.orders === 1 ? "order" : "orders"}{c.back > 0 && <span className="block text-sm text-danger">{c.back} returned</span>}</span>
              <span className="text-right whitespace-nowrap tabular-nums">{money(c.spent)}<span className="block text-sm text-ink-soft">delivered</span></span>
            </li>))}
        </ul>
      ) : <p className="py-10 text-ink-soft">{q ? "No customer matches this search." : show !== "all" ? "Nobody is on this list now." : "No customers yet. The first one appears with your first order."}</p>}
      {(page > 1 || total > page * CUSTOMER_PAGE) && <nav aria-label="Pages" className="mt-8 flex items-center gap-4">{page > 1 && <Link className="btn-line" href={link(page - 1)}>Previous</Link>}{total > page * CUSTOMER_PAGE && <Link className="btn-line" href={link(page + 1)}>Next</Link>}</nav>}
    </>
  );
}
