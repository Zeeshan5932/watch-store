import { query } from "./db.ts";
import { UserError } from "./orders.ts";
import { hasLink, isUuid, normalizePhone, type Review } from "./shared.ts";

export const productReviews = (productId: string) =>
  query<Review>("select id, name, rating, body, visible, created_at from reviews where product_id = $1 and visible order by created_at desc limit 50", [productId]);

export const latestReviews = (limit: number) =>
  query<Review & { product: string; slug: string }>(`select r.id, r.name, r.rating, r.body, r.visible, r.created_at, p.name as product, p.slug
    from reviews r join products p on p.id = r.product_id where r.visible and p.active order by r.created_at desc limit $1::int`, [limit]);

/** Only someone who received this watch can review it, so every review is from a real buyer. */
export async function addReview(r: { productId: string; orderNo: string; phone: string; rating: number; body: string }) {
  const phone = normalizePhone(r.phone), body = r.body.trim();
  if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5) throw new UserError("Choose 1 to 5 stars.");
  if (body.length < 5 || body.length > 1000) throw new UserError("Write a few words about the watch, up to 1000 letters.");
  if (hasLink(body)) throw new UserError("Please leave web addresses out of your review.");
  if (!isUuid(r.productId) || !phone) throw new UserError("Enter the mobile number you ordered with.");
  const [o] = await query<{ id: string; name: string; status: string }>(
    `select o.id, o.name, o.status from orders o where o.order_no = $1 and o.phone = $2
     and exists (select 1 from order_items i where i.order_id = o.id and i.product_id = $3)`, [r.orderNo.trim().toUpperCase(), phone, r.productId]);
  if (!o) throw new UserError("We found no order for this watch with that order number and mobile number.");
  if (o.status !== "delivered") throw new UserError("You can write a review after your watch is delivered.");
  const done = await query("insert into reviews (product_id, order_id, name, rating, body) values ($1,$2,$3,$4,$5) on conflict do nothing returning id",
    [r.productId, o.id, o.name.trim().split(/\s+/)[0], r.rating, body]);
  if (!done.length) throw new UserError("You already reviewed this watch for this order.");
}
