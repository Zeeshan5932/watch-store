import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { DeleteBar, DeleteOne } from "@/components/admin-forms";
import { WatchImage } from "@/components/watch-image";
import { can } from "@/lib/access";
import { requireAccess } from "@/lib/auth";
import { query } from "@/lib/db";
import { NOW_PRICE } from "@/lib/prices";
import { categoryLabel, formatDate, LOW_STOCK, money, type Product } from "@/lib/shared";
import { toggleActive } from "../../actions";
export const metadata: Metadata = { title: "Watches" };
const SIZE = 50;
const STOCK = { all: "true", out: "stock = 0", low: `stock between 1 and ${LOW_STOCK}` };
export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireAccess("watches"), edit = can(user, "watches_edit"), owner = user.role === "owner";
  const sp = await searchParams, q = String(sp.q ?? "").slice(0, 80), show = (["out", "low"] as const).find((s) => s === sp.show) ?? "all", page = Math.max(1, Math.min(9999, parseInt(String(sp.page)) || 1));
  const rows = await query<Product & { total: number; now_price: number }>(
    `select *, ${NOW_PRICE} as now_price, count(*) over()::int as total from products where name || ' ' || brand ilike $1 and ${STOCK[show]} order by created_at desc, id limit ${SIZE} offset ${(page - 1) * SIZE}`, [`%${q.replace(/[\\%_]/g, "\\$&")}%`]);
  const [n] = await query<{ all: number; out: number; low: number }>(`select count(*)::int as all, (count(*) filter (where ${STOCK.out}))::int as out, (count(*) filter (where ${STOCK.low}))::int as low from products`);
  const total = rows[0]?.total ?? 0;
  const done = { added: "Watch added.", saved: "Changes saved.", deleted: `${parseInt(String(sp.n)) || 0} deleted.` }[String(sp.done)];
  const link = (p: number) => `/admin/products?${new URLSearchParams({ q, show, page: String(p) })}`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">Watches</h1>{edit && <Link href="/admin/products/new" className="btn-gold">Add watch</Link>}</div>
      {done && <p role="status" className="mt-5 border-l-4 border-ok bg-ok/10 px-4 py-3 text-ok">{done}</p>}
      <nav aria-label="Stock" className="mt-6 flex flex-wrap gap-x-6">{([["all", "All"], ["out", "Sold out"], ["low", "Low stock"]] as const).map(([k, t]) => <Link key={k} href={`/admin/products?${new URLSearchParams({ q, show: k })}`} aria-current={show === k ? "page" : undefined} className="inline-flex min-h-11 items-center text-ink-soft decoration-gold decoration-2 underline-offset-8 hover:underline aria-[current]:text-ink aria-[current]:underline">{t} {n[k]}</Link>)}</nav>
      <Form action="/admin/products" className="mt-3 flex max-w-lg gap-3"><input type="hidden" name="show" value={show} /><input className="field" type="search" name="q" defaultValue={q} aria-label="Search watches" placeholder="Name or brand" /><button className="btn-line">Search</button></Form>
      {rows.length ? (
        <>
          <div className="mt-6 border-b border-line pb-4">{owner && <DeleteBar key={rows.map((r) => r.id).join()} total={rows.length} />}</div>
          <ul>
            {rows.map((p) => (
              <li key={p.id} className={`grid ${owner ? "grid-cols-[2.75rem_3.5rem_1fr_auto]" : "grid-cols-[3.5rem_1fr_auto]"} items-center gap-x-3 border-b border-line py-4 sm:flex sm:gap-x-5 sm:py-3`}>
                {owner && <label className="-ml-3 row-span-3 grid size-11 place-items-center sm:ml-0"><input type="checkbox" form="bulk" name="id" value={p.id} aria-label={`Select ${p.name}`} className="size-5 accent-gold" /></label>}
                <span className="relative row-span-3 block aspect-[4/5] w-14 self-start overflow-hidden bg-mist"><WatchImage src={p.images[0]} alt="" sizes="56px" /></span>
                <span className="col-span-2 sm:min-w-40 sm:flex-1">{edit ? <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link> : <span className="font-medium">{p.name}</span>}<br /><span className="text-sm text-ink-soft">{categoryLabel(p.category)}{!p.active && ". Hidden from shop"}{p.added_by && `. Added by ${p.added_by}, ${formatDate(p.created_at)}`}</span></span>
                <span className="pt-1 tabular-nums sm:w-28 sm:pt-0">{money(p.now_price)}{p.now_price < p.price && <s className="block text-sm text-ink-soft"><span className="sr-only">Normal price </span>{money(p.price)}</s>}</span>
                <span className={`pt-1 whitespace-nowrap tabular-nums sm:w-24 sm:pt-0 ${p.stock === 0 ? "text-danger" : p.stock <= LOW_STOCK ? "text-gold-ink" : ""}`}>{p.stock ? `${p.stock} in stock` : "Sold out"}</span>
                {edit && <span className={`col-span-2 ${owner ? "col-start-3" : "col-start-2"} -ml-2 flex items-center gap-1 sm:ml-0`}>
                  <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">Edit</Link>
                  <form action={toggleActive}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(!p.active)} /><button className="min-h-11 w-14 underline underline-offset-4">{p.active ? "Hide" : "Show"}</button></form>
                  {owner && <DeleteOne id={p.id} name={p.name} />}
                </span>}
              </li>
            ))}
          </ul>
          {total > SIZE && <nav aria-label="Pages" className="mt-8 flex items-center gap-4">{page > 1 && <Link className="btn-line" href={link(page - 1)}>Previous</Link>}<span>Page {page} of {Math.ceil(total / SIZE)}</span>{page * SIZE < total && <Link className="btn-line" href={link(page + 1)}>Next</Link>}</nav>}
        </>
      ) : <p className="py-10 text-ink-soft">{q ? "No watch matches this search." : show !== "all" ? "No watches here. That is good news." : "There are no watches yet. Add your first one."}</p>}
    </>
  );
}
