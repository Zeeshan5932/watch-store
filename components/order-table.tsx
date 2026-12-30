import Link from "next/link";
import { formatDate, isWallet, money, PAY_LABEL, STATUS_LABEL, type Order, type OrderStatus } from "@/lib/shared";
const TONE: Record<OrderStatus, string> = { pending: "bg-gold-light text-night", confirmed: "bg-[#dbe6fb] text-night", shipped: "bg-[#dbe6fb] text-night", delivered: "bg-[#d8efe2] text-[#1d6b45]", cancelled: "bg-mist text-ink-soft", returned: "bg-mist text-ink-soft" };
export const Status = ({ s }: { s: OrderStatus }) => <span className={`inline-block px-2 py-1 text-sm font-medium ${TONE[s]}`}>{STATUS_LABEL[s]}</span>;
export function OrderTable({ orders, photos, links = true }: { /** False for staff who may not open orders. */ links?: boolean; orders: Order[]; /** The shop promises a photo before sending. */ photos: boolean }) {
  if (!orders.length) return <p className="py-8 text-ink-soft">No orders here yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left max-sm:block">
        <thead className="max-sm:sr-only border-b border-line text-sm text-ink-soft"><tr>{["Order", "Customer", "City", "Total", "Status"].map((h) => <th key={h} className="py-3 pr-5 font-medium">{h}</th>)}</tr></thead>
        <tbody className="max-sm:block">
          {orders.map((o) => (
            <tr key={o.id} className="relative border-b border-line hover:bg-mist max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:gap-x-4 max-sm:gap-y-3 max-sm:py-4">
              <td className="sm:py-3.5 sm:pr-5 sm:whitespace-nowrap">{links ? <Link href={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0">{o.order_no}</Link> : <span className="font-medium">{o.order_no}</span>}<br /><span className="text-sm text-ink-soft">{formatDate(o.created_at)}</span></td>
              <td className="max-sm:order-3 sm:py-3.5 sm:pr-5">{o.name}<br /><span className="text-sm text-ink-soft">{o.phone}</span></td>
              <td className="max-sm:hidden sm:py-3.5 sm:pr-5">{o.city}</td>
              <td className="whitespace-nowrap tabular-nums max-sm:order-4 max-sm:text-right sm:py-3.5 sm:pr-5">{money(o.total)}{isWallet(o.payment_method) && <span className={`block text-sm ${o.paid ? "text-ok" : "text-gold-ink"}`}>{PAY_LABEL[o.payment_method]}, {o.paid ? "paid" : "not paid"}</span>}<span className="block text-sm text-ink-soft sm:hidden">{o.city}</span></td>
              <td className="max-sm:order-2 max-sm:text-right sm:py-3.5"><Status s={o.status} />{o.status === "confirmed" && (photos || o.photo_sent_at) && <span className={`mt-1 block text-sm ${o.photo_sent_at ? "text-ok" : "text-gold-ink"}`}>{o.photo_sent_at ? "Photo sent" : "Photo to send"}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
