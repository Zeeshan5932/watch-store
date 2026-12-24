import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
import { getSettings } from "@/lib/products";
import { money } from "@/lib/shared";
export const metadata: Metadata = { title: "Delivery and returns" };
// OWNER: check this text before launch and add your own return period and delivery times.
export default async function Returns() {
  const s = await getSettings();
  return <TextPage title="Delivery and returns" sections={[
    ["Delivery", `We deliver across Pakistan. ${s.delivery_fee ? `Delivery costs ${money(s.delivery_fee)} per order${s.free_delivery_over ? ` and is free on orders over ${money(s.free_delivery_over)}` : ""}.` : "Delivery is free."} We call to confirm your address before sending.`],
    ["Payment", ["Pay the rider in cash when your order arrives.", (s.easypaisa_number || s.jazzcash_number) && `You can also pay before delivery with ${[s.easypaisa_number && "Easypaisa", s.jazzcash_number && "JazzCash"].filter(Boolean).join(" or ")}. The account number is shown after you order.`].filter(Boolean).join(" ")],
    ["Returns", <>If something is wrong with your watch, <Link className="link text-navy" href="/contact">contact us</Link> with your order number and we will tell you how to return it.</>],
    ["Warranty", "Each watch page shows its warranty period. Keep your order number as proof of purchase."],
  ]} />;
}
