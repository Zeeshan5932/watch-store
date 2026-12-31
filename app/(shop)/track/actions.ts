"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { forgetOrders, rememberOrder } from "@/lib/my-orders";
import { trackOrder } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/shared";

export type TrackState = { error?: string; order_no?: string; phone?: string };

/** Adds an order to the list of this browser, for example one placed on another phone. */
export async function track(_: TrackState, form: FormData): Promise<TrackState> {
  const order_no = String(form.get("order_no") ?? "").slice(0, 20), phone = String(form.get("phone") ?? "").slice(0, 20);
  if (!order_no.trim()) return { order_no, phone, error: "Enter your order number. It starts with WS-." };
  if (!normalizePhone(phone)) return { order_no, phone, error: "Enter a Pakistani mobile number, like 0300 1234567." };
  if (!(await allow(`track:${await clientIp()}`, 20, 15))) return { order_no, phone, error: "Too many tries. Please wait 15 minutes." };
  const r = await trackOrder(order_no, phone);
  if (!r) return { order_no, phone, error: "No order matches this number and phone. Check both and try again." };
  await rememberOrder(r.order.token);
  redirect(`/track#${r.order.order_no}`);
}
export async function clearList() { await forgetOrders(); revalidatePath("/track"); }
