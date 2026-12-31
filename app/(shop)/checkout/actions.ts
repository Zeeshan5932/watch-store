"use server";
import { rememberOrder } from "@/lib/my-orders";
import { placeOrder, UserError, type OrderInput } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { checkCustomer, type FieldErrors } from "@/lib/shared";
import { refuseRobots } from "@/lib/spam";

export type CheckoutResult = { token: string } | { error: string; fields?: FieldErrors };

export async function submitOrder(raw: OrderInput, trap: string): Promise<CheckoutResult> {
  try {
    refuseRobots(trap);
    const input: OrderInput = {
      name: String(raw?.name ?? ""), phone: String(raw?.phone ?? ""), address: String(raw?.address ?? ""), city: String(raw?.city ?? ""),
      items: Array.isArray(raw?.items) ? raw.items.map((i) => ({ id: String(i?.id), qty: Number(i?.qty), color: String(i?.color ?? "").slice(0, 30) })) : [],
      expectedTotal: Number(raw?.expectedTotal), requestKey: String(raw?.requestKey ?? ""),
    };
    const fields = checkCustomer(input);
    if (Object.keys(fields).length) return { error: "Please correct the marked fields.", fields };
    if (!(await allow(`order:${await clientIp()}`, 20, 60))) return { error: "Too many orders from this connection. Please try again in an hour." };
    const { token } = await placeOrder(input);
    await rememberOrder(token);
    return { token };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("Order failed", e);
    return { error: "The order did not go through. Nothing was ordered. Please try again." };
  }
}
