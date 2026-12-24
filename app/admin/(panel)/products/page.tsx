import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { DeleteBar, DeleteOne } from "@/components/admin-forms";
import { WatchImage } from "@/components/watch-image";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { categoryLabel, LOW_STOCK, money, type Product } from "@/lib/shared";
import { toggleActive } from "../../actions";
export const metadata: Metadata = { title: "Watches" };
const SIZE = 50;
export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams, q = String(sp.q ?? "").slice(0, 80), page = Math.max(1, Math.min(9999, parseInt(String(sp.page)) || 1));
  const rows = await query<Product & { total: number }>(
    `select *, count(*) over()::int as total from products where name || ' ' || brand ilike $1 order by created_at desc, id limit ${SIZE} offset ${(page - 1) * SIZE}`, [`%${q.replace(/[\\%_]/g, "\\$&")}%`]);
  const total = rows[0]?.total ?? 0;
  const done = { added: "Watch added.", saved: "Changes saved.", deleted: `${parseInt(String(sp.n)) || 0} deleted.` }[String(sp.done)];
  const link = (p: number) => `/admin/products?${new URLSearchParams({ q, page: String(p) })}`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">Watches</h1><Link href="/admin/products/new" className="btn-navy">Add watch</Link></div>
      {done && <p role="status" className="mt-5 border-l-4 border-ok bg-[#eef7f2] px-4 py-3 text-ok">{done}</p>}
      <Form action="/admin/products" className="mt-6 flex max-w-lg gap-3"><input className="field" type="search" name="q" defaultValue={q} aria-label="Search watches" placeholder="Name or brand" /><button className="btn-line">Search</button></Form>
      {rows.length ? (
        <>
          <div className="mt-6 border-b border-line pb-4"><DeleteBar key={rows.map((r) => r.id).join()} total={rows.length} /></div>
          <ul>
            {rows.map((p) => (
              <li key={p.id} className="grid grid-cols-[2.75rem_3.5rem_1fr_auto] items-center gap-x-3 border-b border-line py-4 sm:flex sm:gap-x-5 sm:py-3">
                <label className="-ml-3 row-span-3 grid size-11 place-items-center sm:ml-0"><input type="checkbox" form="bulk" name="id" value={p.id} aria-label={`Select ${p.name}`} className="size-5 accent-navy" /></label>
                <span className="relative row-span-3 block aspect-[4/5] w-14 self-start overflow-hidden bg-mist"><WatchImage src={p.images[0]} alt="" sizes="56px" /></span>
                <span className="col-span-2 sm:min-w-40 sm:flex-1"><Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link><br /><span className="text-sm text-navy-soft">{categoryLabel(p.category)}{!p.active && ". Hidden from shop"}</span></span>
                <span className="pt-1 tabular-nums sm:w-28 sm:pt-0">{money(p.price)}</span>
                <span className={`pt-1 whitespace-nowrap tabular-nums sm:w-24 sm:pt-0 ${p.stock === 0 ? "text-danger" : p.stock <= LOW_STOCK ? "text-gold-ink" : ""}`}>{p.stock ? `${p.stock} in stock` : "Sold out"}</span>
                <span className="col-span-2 col-start-3 -ml-2 flex items-center gap-1 sm:ml-0">
                  <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">Edit</Link>
                  <form action={toggleActive}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(!p.active)} /><button className="min-h-11 w-14 underline underline-offset-4">{p.active ? "Hide" : "Show"}</button></form>
                  <DeleteOne id={p.id} name={p.name} />
                </span>
              </li>
            ))}
          </ul>
          {total > SIZE && <nav aria-label="Pages" className="mt-8 flex items-center gap-4">{page > 1 && <Link className="btn-line" href={link(page - 1)}>Previous</Link>}<span>Page {page} of {Math.ceil(total / SIZE)}</span>{page * SIZE < total && <Link className="btn-line" href={link(page + 1)}>Next</Link>}</nav>}
        </>
      ) : <p className="py-10 text-navy-soft">{q ? "No watch matches this search." : "There are no watches yet. Add your first one."}</p>}
    </>
  );
}
