import { money, PAY_LABEL, WALLETS, type Settings } from "./shared.ts";

export type Faq = { q: string; a: string; /** The same answer in Roman Urdu, for the helper. */ ur: string; /** Words that lead the helper to this answer. */ words: string[] };

export const wallets = (s: Settings) => WALLETS.filter((w) => s[`${w}_number`]).map((w) => PAY_LABEL[w]);
export const payWays = (s: Settings) => ["cash on delivery", ...wallets(s)].join(", ").replace(/, ([^,]*)$/, " or $1");
export const deliveryText = (s: Settings) =>
  s.delivery_fee ? `Delivery is ${money(s.delivery_fee)} per order${s.free_delivery_over ? `, and free over ${money(s.free_delivery_over)}` : ""}.` : "Delivery is free.";

/**
 * The questions on the FAQ page. The helper uses the same list, so both always say the same thing.
 * OWNER: change the answers here. Only promise what you really do.
 */
export function faqs(s: Settings): Faq[] {
  const w = wallets(s).join(" or "), wUr = wallets(s).join(" ya ");
  return [
    {
      q: "How do I order a watch?",
      a: "Open a watch, choose the colour and press Buy now. Fill in your name, mobile number and address. We then call you to confirm before we send anything. You do not need an account.",
      ur: "Watch kholein, rang chunein aur Buy now dabayein. Naam, mobile number aur address likhein. Bhejne se pehle hum call kar ke confirm karte hain. Account banane ki zaroorat nahi.",
      words: ["buy", "purchase", "khareed", "khareedna", "kharidna", "account", "register", "signup", "order", "mangwana", "mangwani"],
    },
    {
      q: "How can I pay?",
      a: `Pay the rider in cash when your order arrives.${w ? ` You can also pay before delivery with ${w}.` : ""}`,
      ur: `Order aane par rider ko cash dein.${wUr ? ` Ya delivery se pehle ${wUr} se pay karein.` : ""}`,
      words: ["pay", "payment", "cash", "cod", "card", "bank", "paise", "paisay", "adaigi"],
    },
    ...(w ? [{
      q: `How does ${w} payment work?`,
      a: `Choose ${w} at checkout and place the order. The next page shows our account number and the exact amount. Send the money, then write the transaction ID on that page. We check it and call you.`,
      ur: `Checkout par ${wUr} chunein aur order karein. Agle page par account number aur raqam likhi hogi. Paise bhej kar transaction ID wahin likh dein. Hum check kar ke call karte hain.`,
      words: ["easypaisa", "easypaise", "easy", "jazzcash", "jazz", "wallet", "transaction", "trx", "tid"],
    }] : []),
    {
      q: "What does delivery cost?",
      a: `We deliver across Pakistan. ${deliveryText(s)}`,
      ur: `Hum poore Pakistan mein deliver karte hain. ${s.delivery_fee ? `Delivery ${money(s.delivery_fee)} fi order hai${s.free_delivery_over ? `, aur ${money(s.free_delivery_over)} se upar free` : ""}.` : "Delivery free hai."}`,
      words: ["delivery", "shipping", "charges", "fee", "deliver", "city", "shehar", "karachi", "lahore", "islamabad", "rawalpindi", "faisalabad", "multan", "peshawar", "quetta"],
    },
    {
      q: "When will my watch arrive?",
      a: "We tell you the expected day when we call to confirm your order. After that you can follow it on the Track order page.",
      ur: "Order confirm karne ki call par hum andazan din bata dete hain. Us ke baad Track order page par dekh sakte hain.",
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
