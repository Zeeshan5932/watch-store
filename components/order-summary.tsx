import Link from "next/link";
import { PAY_LABEL, STATUS_LABEL, type Order, type OrderItem, type OrderStatus } from "@/lib/shared";
import { SumRows } from "./cart-view";
import { Price } from "./price";

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];
export function Progress({ status }: { status: OrderStatus }) {
  const at = STEPS.indexOf(status);
  if (at < 0) return <p className="notice">This order was {STATUS_LABEL[status].toLowerCase()}.</p>;
  return (
    <div>
      <div className="relative mx-[12.5%] h-1 rounded bg-line"><div className="fill absolute inset-y-0 left-0 origin-left rounded bg-gold" style={{ width: `${(at / 3) * 100}%` }} /></div>
      <ol className="-mt-2.5 grid grid-cols-4 text-center text-sm">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === at ? "step" : undefined} className={i <= at ? "font-medium" : "text-ink-soft"}>
            <span className={`relative mx-auto mb-2 block size-4 rounded-full border-2 ${i <= at ? "border-gold bg-gold" : "border-line bg-page"}`} />{STATUS_LABEL[s]}
          </li>
        ))}
      </ol>
    </div>
  );
}
export function Items({ order, items }: { order: Pick<Order, "subtotal" | "delivery_fee" | "total" | "status" | "payment_method" | "paid">; items: OrderItem[] }) {
  return (
    <div>
      <ul className="mb-4 space-y-2 border-b border-line pb-4">
        {items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.product_name}{i.color && `, ${i.color}`} × {i.quantity}{order.status === "delivered" && i.slug && <Link href={`/products/${i.slug}#reviews`} className="block text-sm underline underline-offset-4">Write a review</Link>}</span><span className="text-right"><Price p={{ price: i.price, was: i.full_price }} n={i.quantity} /></span></li>)}
      </ul>
      <SumRows subtotal={order.subtotal} fee={order.delivery_fee} total={order.total} saved={items.reduce((n, i) => n + (i.full_price ? (i.full_price - i.price) * i.quantity : 0), 0)} />
      <p className="mt-4 flex justify-between gap-4 text-sm text-ink-soft"><span>Payment</span><span>{PAY_LABEL[order.payment_method]}{order.payment_method !== "cod" && (order.paid ? ", received" : ", not received yet")}</span></p>
    </div>
  );
}
