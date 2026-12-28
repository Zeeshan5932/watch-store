import Link from "next/link";
import { OrderTable } from "@/components/order-table";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/products";
import { LOW_STOCK, money, type Order, type Product } from "@/lib/shared";
export default async function Dashboard() {
  await requireAdmin();
  const [[n], orders, low, s] = await Promise.all([
    query<{ today: number; pending: number; sales: number; low: number }>(`select
      (select count(*)::int from orders where (created_at at time zone 'Asia/Karachi')::date = (now() at time zone 'Asia/Karachi')::date) as today,
      (select count(*)::int from orders where status = 'pending') as pending,
      (select coalesce(sum(total),0)::float8 from orders where status = 'delivered') as sales,
      (select count(*)::int from products where active and stock <= $1::int) as low`, [LOW_STOCK]),
    query<Order>("select * from orders order by created_at desc limit 8"),
    query<Product>("select * from products where active and stock <= $1::int order by stock, name limit 20", [LOW_STOCK]),
    getSettings(),
  ]);
  return (
    <>
      <h1 className="text-3xl">Dashboard</h1>
      <dl className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        {[["Orders today", n.today], ["Waiting to confirm", n.pending], ["Delivered sales", money(n.sales)], ["Low stock", n.low]].map(([k, v]) => <div key={k} className="bg-white p-4 sm:p-6"><dt className="text-navy-soft">{k}</dt><dd className="mt-1 text-2xl whitespace-nowrap tabular-nums sm:text-3xl">{v}</dd></div>)}
      </dl>
      <div className="mt-12 grid gap-12 xl:grid-cols-[1fr_20rem]">
        <section className="min-w-0"><h2 className="text-xl">Recent orders</h2><OrderTable orders={orders} photos={s.photo_promise} /></section>
        <section><h2 className="text-xl">Low stock ({LOW_STOCK} or fewer)</h2>
          {low.length ? <ul className="mt-3">{low.map((p) => <li key={p.id} className="border-b border-line"><Link className="flex justify-between gap-4 py-3 hover:underline" href={`/admin/products/${p.id}`}><span>{p.name}</span><span className={p.stock ? "text-gold-ink" : "text-danger"}>{p.stock || "Sold out"}</span></Link></li>)}</ul> : <p className="py-4 text-navy-soft">All watches have enough stock.</p>}</section>
      </div>
    </>
  );
}
