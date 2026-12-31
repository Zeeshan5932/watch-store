"use server";
import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { addReview } from "@/lib/reviews";
import { refuseRobots } from "@/lib/spam";

export type ReviewState = { ok?: boolean; error?: string };
export async function sendReview(_: ReviewState, f: FormData): Promise<ReviewState> {
  const t = (k: string, max: number) => String(f.get(k) ?? "").slice(0, max);
  try {
    refuseRobots(f.get("leave_empty"));
    if (!(await allow(`review:${await clientIp()}`, 10, 60))) return { error: "Too many tries. Please wait an hour." };
    await addReview({ productId: t("product", 40), orderNo: t("order_no", 20), phone: t("phone", 20), rating: Number(t("rating", 2)), body: t("body", 1001) });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("Review failed", e);
    return { error: "Your review was not saved. Please try again." };
  }
  revalidatePath("/products/[slug]", "page");
  return { ok: true };
}
