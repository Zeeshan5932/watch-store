import { money, saleText, type Settings } from "./shared.ts";

export type Faq = { q: string; a: string; /** The same answer in Roman Urdu, for the helper. */ ur: string; /** Words that lead the helper to this answer. */ words: string[] };

export const deliveryText = (s: Settings) =>
  s.delivery_fee ? `Delivery is ${money(s.delivery_fee)} per order${s.free_delivery_over ? `, and free over ${money(s.free_delivery_over)}` : ""}.` : "Delivery is free.";

/**
 * The questions on the FAQ page. The helper uses the same list, so both always say the same thing.
 * OWNER: change the answers here. Only promise what you really do.
 */
export function faqs(s: Settings): Faq[] {
  return [
    {
      q: "How do I order a watch?",
      a: "Open a watch, choose the colour and press Buy now. Fill in your name, mobile number and address. We then call you to confirm before we send anything. You do not need an account.",
      ur: "Watch kholein, rang chunein aur Buy now dabayein. Naam, mobile number aur address likhein. Bhejne se pehle hum call kar ke confirm karte hain. Account banane ki zaroorat nahi.",
      words: ["buy", "purchase", "khareed", "khareedna", "kharidna", "account", "register", "signup", "order", "mangwana", "mangwani"],
    },
    {
      q: "How can I pay?",
      a: "Pay the rider in cash when your order arrives. Cash on delivery is the only way to pay, so you never pay before you have your watch.",
      ur: "Order aane par rider ko cash dein. Sirf cash on delivery hai, is liye watch milne se pehle kuch nahi dena.",
      words: ["pay", "payment", "cash", "cod", "card", "bank", "paise", "paisay", "adaigi", "easypaisa", "easypaise", "jazzcash", "wallet"],
    },
    {
      q: "Is there a sale or discount?",
      a: s.sale_on ? `Yes. ${s.sale_name || "Our sale"}: ${saleText(s)}. The price you see already includes it.` : "There is no shop-wide sale today. When a watch costs less, its page shows the old price crossed out next to the new one.",
      ur: s.sale_on ? `Ji. ${s.sale_name || "Sale"}: ${saleText(s)}. Jo qeemat likhi hai us mein discount shamil hai.` : "Aaj koi bari sale nahi. Jis watch ki qeemat kam ho, us par purani qeemat kati hui dikhti hai.",
      words: ["sale", "discount", "discounts", "offer", "offers", "off", "promo", "voucher", "coupon", "riayat", "raayat"],
    },
    {
      q: "What does delivery cost?",
      a: `We deliver across Pakistan. ${deliveryText(s)}`,
      ur: `Hum poore Pakistan mein deliver karte hain. ${s.delivery_fee ? `Delivery ${money(s.delivery_fee)} fi order hai${s.free_delivery_over ? `, aur ${money(s.free_delivery_over)} se upar free` : ""}.` : "Delivery free hai."}`,
      words: ["delivery", "shipping", "charges", "fee", "deliver", "city", "shehar", "karachi", "lahore", "islamabad", "rawalpindi", "faisalabad", "multan", "peshawar", "quetta"],
    },
    {
      q: "When will my watch arrive?",
      a: "We tell you the expected day when we call to confirm your order. After that you can follow it on the My orders page.",
      ur: "Order confirm karne ki call par hum andazan din bata dete hain. Us ke baad My orders page par dekh sakte hain.",
      words: ["when", "arrive", "time", "days", "long", "kab", "din", "kitne", "milegi", "pohanchegi", "ayegi", "aayegi"],
    },
    {
      q: "Can I change or cancel my order?",
      a: "Yes, until it is sent. Tell us when we call to confirm, or contact us with your order number.",
      ur: "Ji, bhejne se pehle tak. Confirm ki call par bata dein, ya order number ke saath rabta karein.",
      words: ["cancel", "change", "edit", "cancle", "badalna", "tabdeel"],
    },
    ...(s.photo_promise ? [{
      q: "Do I get a photo of my watch before you send it?",
      a: "Yes. When your order is confirmed, we send a photo of your own watch on WhatsApp, to the mobile number on your order. If anything is not right, tell us before it leaves.",
      ur: "Ji. Order confirm hone ke baad hum aap ki apni watch ki photo WhatsApp par bhejte hain, usi number par jo order mein likha hai. Kuch theek na lage to bhejne se pehle bata dein.",
      words: ["photo", "photos", "picture", "pictures", "pic", "pics", "tasveer", "tasweer"],
    }] : []),
    {
      q: "What if something is wrong with my watch?",
      a: "Contact us with your order number and we will tell you how to return it.",
      ur: "Order number ke saath hum se rabta karein, hum wapsi ka tareeqa bata denge.",
      words: ["return", "refund", "exchange", "broken", "damaged", "problem", "faulty", "wrong", "wapis", "wapas", "wapsi", "kharab", "toot"],
    },
    {
      q: "Does the watch come in a gift box?",
      a: !s.gift_boxes ? "Not at the moment. When a watch comes in a gift box, its page says so." : "Every watch that says \"gift box\" comes in our black Azvora box with a cushion inside. The last photo of the watch shows the box.",
      ur: !s.gift_boxes ? "Abhi nahi. Jo watch gift box mein aati ho, us ke page par likha hota hai." : "Jis watch par \"gift box\" likha hai wo hamare black Azvora box mein aati hai, andar cushion ke saath. Watch ki aakhri photo mein box dikhaya gaya hai.",
      words: ["box", "packing", "packaging", "dabba"],
    },
    {
      q: "Is there a warranty?",
      a: "Each watch page shows its own warranty period. Keep your order number as proof of purchase.",
      ur: "Har watch ke page par us ki warranty likhi hai. Order number sambhal kar rakhein, wahi saboot hai.",
      words: ["warranty", "guarantee", "waranty", "guaranty", "garanti"],
    },
    {
      q: "Who writes the reviews?",
      a: "Only people whose order was delivered. We check the order number and mobile number before a review appears.",
      ur: "Sirf wo log jin ka order deliver ho chuka ho. Review se pehle order number aur mobile number check hota hai.",
      words: ["review", "reviews", "rating", "feedback"],
    },
  ];
}
