import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/text-page";
export const metadata: Metadata = { title: "Privacy" };
export default function Privacy() {
  return <TextPage title="Privacy" sections={[
    ["What we keep", "When you order, we save your name, mobile number, address, city and what you bought. We keep your past orders and may write short notes about them, such as what you asked us on a call. A review shows your first name."],
    ["Why we need it", "We use it to confirm, deliver and support your orders, and to answer you better when you contact us again. Our delivery partner receives what they need to reach you."],
    ["In your browser", "Your cart, saved watches and the list of your orders are kept on your own device. You can remove the order list on the My orders page. This website has no advertising trackers."],
    ["Counting visits", "We count visits with Vercel Web Analytics: which pages are opened, from which country, on what kind of device, and which website a visitor came from. It uses no cookies, and it does not get your name, number, searches or order pages."],
    ["Protection from misuse", "We store your internet address for a short time to limit fake orders and repeated tries."],
    ["Your choices", <>To correct or remove your details, <Link className="link text-ink" href="/contact">contact us</Link>.</>],
  ]} />;
}
