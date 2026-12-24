"use server";
import { revalidatePath } from "next/cache";
import { savePaymentRef, UserError } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";

export type PayState = { error?: string };
export async function sendPayment(_: PayState, f: FormData): Promise<PayState> {
  try {
    if (!(await allow(`pay:${await clientIp()}`, 20, 60))) return { error: "Too many tries. Please wait an hour." };
    await savePaymentRef(String(f.get("token") ?? "").slice(0, 60), String(f.get("ref") ?? "").slice(0, 40));
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("Payment ID failed", e);
    return { error: "The transaction ID was not saved. Please try again." };
  }
  revalidatePath("/order/[token]", "page");
  return {};
}
