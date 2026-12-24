import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return <TextPage title="Privacy" sections={[
    ["What we keep", "When you order, we save your name, mobile number, address, city and what you bought. If you pay by Easypaisa or JazzCash, we also save the transaction ID. A review shows your first name."],
    ["Why we need it", "We use it to confirm, deliver and support your order. Our delivery partner receives what they need to reach you."],
    ["In your browser", "Your cart is saved on your own device. This website has no advertising trackers."],
    ["Protection from misuse", "We store your internet address for a short time to limit fake orders and repeated tries."],
    ["Your choices", <>To correct or remove your details, <Link className="link text-navy" href="/contact">contact us</Link>.</>],
  ]} />;
}
