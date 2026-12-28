import type { Metadata } from "next";
import Link from "next/link";
import { OrderTable } from "@/components/order-table";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/products";
import { STATUS_LABEL, type Order, type OrderStatus } from "@/lib/shared";
export const metadata: Metadata = { title: "Orders" };
const SIZE = 50;
export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams, page = Math.max(1, Math.min(9999, parseInt(String(sp.page)) || 1));
  const status = Object.hasOwn(STATUS_LABEL, String(sp.status)) ? (sp.status as OrderStatus) : null;
  const [orders, counts, s] = await Promise.all([
    query<Order>(`select * from orders where ($1::text is null or status = $1) order by created_at desc limit ${SIZE + 1} offset ${(page - 1) * SIZE}`, [status]),
    query<{ status: OrderStatus; n: number }>("select status, count(*)::int as n from orders group by status"),
    getSettings(),
  ]);
  const tab = (s: OrderStatus | null) => <Link key={s ?? "all"} href={s ? `/admin/orders?status=${s}` : "/admin/orders"} aria-current={s === status ? "page" : undefined} className="border-b-2 border-transparent py-3 whitespace-nowrap aria-[current]:border-gold aria-[current]:font-medium">{s ? STATUS_LABEL[s] : "All"} <span className="text-sm text-navy-soft tabular-nums">{s ? counts.find((c) => c.status === s)?.n ?? 0 : counts.reduce((a, c) => a + c.n, 0)}</span></Link>;
  const link = (p: number) => `/admin/orders?${new URLSearchParams({ ...(status && { status }), page: String(p) })}`;
  return (
    <>
      <h1 className="text-3xl">Orders</h1>
      <nav aria-label="Order status" className="no-bar mt-4 flex gap-6 overflow-x-auto border-b border-line">{[null, ...(Object.keys(STATUS_LABEL) as OrderStatus[])].map(tab)}</nav>
      <OrderTable orders={orders.slice(0, SIZE)} photos={s.photo_promise} />
      <div className="mt-6 flex gap-3">{page > 1 && <Link className="btn-line" href={link(page - 1)}>Newer</Link>}{orders.length > SIZE && <Link className="btn-line" href={link(page + 1)}>Older</Link>}</div>
    </>
  );
}
