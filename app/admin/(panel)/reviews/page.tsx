import type { Metadata } from "next";
import Link from "next/link";
import { DeleteReview } from "@/components/admin-forms";
import { Stars } from "@/components/stars";
import { can } from "@/lib/access";
import { requireAccess } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, type Review } from "@/lib/shared";
import { toggleReview } from "../../actions";
export const metadata: Metadata = { title: "Reviews" };
export default async function Reviews() {
  const user = await requireAccess("reviews");
  const rows = await query<Review & { product: string; product_id: string; order_no: string; order_id: string }>(
    `select r.*, p.name as product, o.order_no from reviews r join products p on p.id = r.product_id join orders o on o.id = r.order_id order by r.created_at desc limit 200`);
  return (
    <>
      <h1 className="text-3xl">Reviews</h1>
      <p className="mt-2 text-ink-soft">Only customers whose order was delivered can write a review.</p>
      {rows.length ? <ul className="mt-6 border-t border-line">{rows.map((r) => (
        <li key={r.id} className="border-b border-line py-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Stars value={r.rating} />{can(user, "watches_edit") ? <Link href={`/admin/products/${r.product_id}`} className="font-medium hover:underline">{r.product}</Link> : <span className="font-medium">{r.product}</span>}{!r.visible && <span className="bg-mist px-2 py-1 text-sm">Hidden from shop</span>}</div>
          <p className="mt-2 max-w-prose break-words whitespace-pre-line">{r.body}</p>
          <p className="mt-2 text-sm text-ink-soft">{r.name}, {formatDate(r.created_at)}, {can(user, "orders") ? <Link href={`/admin/orders/${r.order_id}`} className="underline underline-offset-4">{r.order_no}</Link> : r.order_no}</p>
          <div className="mt-1 -ml-2 flex gap-2">{can(user, "reviews_edit") && <form action={toggleReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="visible" value={String(!r.visible)} /><button className="min-h-11 px-2 underline underline-offset-4">{r.visible ? "Hide" : "Show"}</button></form>}{user.role === "owner" && <DeleteReview id={r.id} name={r.name} />}</div>
        </li>))}</ul> : <p className="py-10 text-ink-soft">No reviews yet.</p>}
    </>
  );
}
