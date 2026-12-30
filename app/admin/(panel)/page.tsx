import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { OrderTable, Status } from "@/components/order-table";
import { can } from "@/lib/access";
import { requireAccess } from "@/lib/auth";
import { customerCounts, listCustomers } from "@/lib/customers";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/products";
import { LOW_STOCK, money, saleText, type Order, type Product } from "@/lib/shared";
import { cityStats, periodStats, statusStats, watchStats } from "@/lib/stats";
const LOCAL = "at time zone 'Asia/Karachi'";
export default async function Dashboard() {
  const user = await requireAccess("dashboard"), seeOrders = can(user, "orders"), seePeople = can(user, "customers"), seeWatches = can(user, "watches");
  const s = await getSettings();
  const [[n], orders, low, months, periods, statuses, watches, cities, people, due] = await Promise.all([
    query<{ photo: number; low: number }>(`select (count(*) filter (where status = 'confirmed' and photo_sent_at is null))::int as photo,
      (select count(*)::int from products where active and stock <= $1::int) as low from orders`, [LOW_STOCK]),
    seeOrders ? query<Order>("select * from orders order by created_at desc limit 8") : [],
    query<Product>("select * from products where active and stock <= $1::int order by stock, name limit 8", [LOW_STOCK]),
    query<{ month: string; sales: number; orders: number }>(`select to_char(m, 'Mon') as month, coalesce(sum(o.total), 0)::float8 as sales, count(o.id)::int as orders
      from generate_series(date_trunc('month', now() ${LOCAL}) - interval '5 months', date_trunc('month', now() ${LOCAL}), interval '1 month') m
      left join orders o on o.status = 'delivered' and date_trunc('month', o.created_at ${LOCAL}) = m group by m order by m`),
    periodStats(), statusStats(), watchStats(), cityStats(),
    customerCounts(),
    seePeople ? listCustomers({ show: "due" }) : [],
  ]);
  const max = Math.max(1, ...months.map((m) => m.sales)), sold = months.some((m) => m.sales);
  const at = (name: string) => periods.find((p) => p.name === name)!, count = (st: string) => statuses.find((x) => x.status === st)!.orders;
  const todo = ([
    ...(seeOrders ? [
      [count("pending"), "Call and confirm", "/admin/orders?status=pending"],
      ...(s.photo_promise ? [[n.photo, "Send the watch photo", "/admin/orders?status=confirmed"]] : []),
      [count("confirmed"), "Pack and ship", "/admin/orders?status=confirmed"],
    ] : []),
    ...(seePeople ? [[people.due, "Contact again", "/admin/customers?show=due"]] : []),
  ] as [number, string, string][]).filter(([k]) => k);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6"><h1 className="text-3xl">Dashboard</h1>{s.sale_on && <p className="text-ok">Sale is on: {saleText(s)}</p>}</div>
      <dl className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        {[["Orders today", at("Today").orders], ["Sales this month", money(at("This month").sales)], ["On the way", count("shipped")], ["Customers", people.all]].map(([k, v]) => <div key={k} className="bg-page p-4 sm:p-6"><dt className="text-ink-soft">{k}</dt><dd className="mt-1 text-2xl whitespace-nowrap tabular-nums sm:text-3xl">{v}</dd></div>)}
      </dl>

      <section className="mt-12 min-w-0"><h2 className="text-xl">Orders and sales</h2><p className="text-sm text-ink-soft">By the day the order was placed. Sales are delivered orders, with delivery fee. Watches do not count cancelled or returned orders.</p>
        <DataTable label="Orders and sales" head={["Period", "Sales", "Orders", "Watches", "Delivered", "Cancelled or returned", "Average order"]}
          rows={periods.map((p) => [<span key="n" className="whitespace-nowrap">{p.name}</span>, <span key="s" className="font-semibold">{money(p.sales)}</span>, p.orders, p.watches, p.delivered, p.lost, p.delivered ? money(p.average) : "–"])} />
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section className="min-w-0"><h2 className="text-xl">Orders by status</h2>
          <DataTable label="Orders by status" head={["Status", "Orders", "Value"]} rows={statuses.map((x) => [seeOrders ? <Link key="l" href={`/admin/orders?status=${x.status}`} className="hover:underline"><Status s={x.status} /></Link> : <Status key="s" s={x.status} />, x.orders, money(x.value)])} />
        </section>
        <section><h2 className="text-xl">To do</h2>
          {todo.length ? <ul className="mt-3 border-t border-line">{todo.map(([k, t, h]) => <li key={t} className="border-b border-line"><Link href={h} className="flex min-h-12 items-center justify-between gap-4 py-2 hover:underline">{t}<span className="font-semibold tabular-nums">{k}</span></Link></li>)}</ul> : <p className="py-4 text-ink-soft">Nothing is waiting for you.</p>}
          {due.length > 0 && <><h3 className="mt-6 font-medium">Customers to contact</h3><ul>{due.slice(0, 5).map((c) => <li key={c.id}><Link href={`/admin/customers/${c.id}`} className="block py-2 hover:underline">{c.name}{c.follow_up_about && <span className="text-ink-soft">, {c.follow_up_about}</span>}</Link></li>)}</ul></>}
        </section>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section className="min-w-0"><h2 className="text-xl">Best selling watches</h2>
          <DataTable label="Best selling watches" head={["Watch", "Sold", "Value", "In stock"]} empty="No sales yet." rows={watches.map((w) => [w.name, w.sold, money(w.value), w.stock === null ? "Deleted" : <span key="k" className={w.stock === 0 ? "text-danger" : w.stock <= LOW_STOCK ? "text-gold-ink" : ""}>{w.stock || "Sold out"}</span>])} />
        </section>
        <section><h2 className="text-xl">Sales by month</h2><p className="text-sm text-ink-soft">Delivered orders, by the day they were ordered</p>
          {sold ? <ol className="mt-5 grid grid-cols-6 gap-2 sm:gap-4">{months.map((m, i) => (
            <li key={i} title={`${m.month}: ${money(m.sales)}, ${m.orders} orders`} className="text-center">
              <div className="flex h-44 flex-col justify-end border-b border-edge"><span className="mb-1 text-xs tabular-nums sm:text-sm"><span className="sr-only">{m.month}: </span>{m.sales.toLocaleString("en-US")}</span>{m.sales > 0 && <span className="mx-auto w-full max-w-10 rounded-t bg-[#a67c2e]" style={{ height: `${Math.max(2, (m.sales / max) * 82)}%` }} />}</div>
              <span className="mt-1.5 block text-sm text-ink-soft" aria-hidden>{m.month}</span>
            </li>))}</ol> : <p className="py-4 text-ink-soft">The chart starts with your first delivered order.</p>}
        </section>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section className="min-w-0"><h2 className="text-xl">Cities</h2><DataTable label="Orders by city" head={["City", "Orders", "Value"]} empty="No orders yet." rows={cities.map((c) => [c.name, c.orders, money(c.value)])} /></section>
        <section className="min-w-0"><h2 className="text-xl">Low stock ({LOW_STOCK} or fewer)</h2>
          <DataTable label="Low stock" head={["Watch", "In stock"]} empty="All watches have enough stock." rows={low.map((p) => [seeWatches ? <Link key="l" className="hover:underline" href={can(user, "watches_edit") ? `/admin/products/${p.id}` : "/admin/products?show=low"}>{p.name}</Link> : p.name, <span key="k" className={p.stock ? "text-gold-ink" : "text-danger"}>{p.stock || "Sold out"}</span>])} />
          {n.low > low.length && seeWatches && <Link href="/admin/products?show=low" className="link inline-flex min-h-11 items-center">See all {n.low}</Link>}
        </section>
      </div>

      {seeOrders && <section className="mt-12 min-w-0"><h2 className="text-xl">Recent orders</h2><OrderTable orders={orders} photos={s.photo_promise} /></section>}
    </>
  );
}
