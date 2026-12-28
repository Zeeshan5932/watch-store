"use server";
import { trackOrder } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";

type Found = NonNullable<Awaited<ReturnType<typeof trackOrder>>>;
export type TrackState = { error?: string; order_no?: string; phone?: string; found?: { order: Pick<Found["order"], "order_no" | "status" | "subtotal" | "delivery_fee" | "total" | "created_at" | "payment_method" | "paid" | "photo_sent_at">; payLink?: string; items: Found["items"] } };

export async function track(_: TrackState, form: FormData): Promise<TrackState> {
  const order_no = String(form.get("order_no") ?? "").slice(0, 20), phone = String(form.get("phone") ?? "").slice(0, 20);
  if (!(await allow(`track:${await clientIp()}`, 20, 15))) return { order_no, phone, error: "Too many tries. Please wait 15 minutes." };
  const r = await trackOrder(order_no, phone);
  if (!r) return { order_no, phone, error: "No order matches this number and phone. Check both and try again." };
  const { status, subtotal, delivery_fee, total, created_at, payment_method, paid, photo_sent_at } = r.order; // never send the name or address back
  return { order_no, phone, found: { order: { order_no: r.order.order_no, status, subtotal, delivery_fee, total, created_at, payment_method, paid, photo_sent_at }, items: r.items,
    payLink: payment_method !== "cod" && !paid && (status === "pending" || status === "confirmed") ? `/order/${r.order.token}` : undefined } };
}
