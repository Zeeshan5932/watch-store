"use server";
import { checkCustomer, placeOrder, UserError, type FieldErrors, type OrderInput } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";

export type CheckoutResult = { token: string } | { error: string; fields?: FieldErrors };

export async function submitOrder(raw: OrderInput): Promise<CheckoutResult> {
  try {
    const input: OrderInput = {
      name: String(raw?.name ?? ""), phone: String(raw?.phone ?? ""), address: String(raw?.address ?? ""), city: String(raw?.city ?? ""),
      items: Array.isArray(raw?.items) ? raw.items.map((i) => ({ id: String(i?.id), qty: Number(i?.qty), color: String(i?.color ?? "").slice(0, 30) })) : [],
      payment: raw?.payment === undefined ? "cod" : (String(raw.payment) as OrderInput["payment"]),
      expectedTotal: Number(raw?.expectedTotal), requestKey: String(raw?.requestKey ?? ""),
    };
    const fields = checkCustomer(input);
    if (Object.keys(fields).length) return { error: "Please correct the marked fields.", fields };
    if (!(await allow(`order:${await clientIp()}`, 20, 60))) return { error: "Too many orders from this connection. Please try again in an hour." };
    return { token: (await placeOrder(input)).token };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("Order failed", e);
    return { error: "The order did not go through. Nothing was ordered. Please try again." };
  }
}
