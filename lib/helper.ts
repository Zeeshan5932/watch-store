import { faqs } from "./faq.ts";
import { trackOrder } from "./orders.ts";
import { CATEGORY_WORDS, findProducts, getSettings, productsNamedIn } from "./products.ts";
import { colorIn, money, photosFor, STATUS_LABEL, STATUS_NOTE, whatsappLink, type ShopProduct } from "./shared.ts";

/** The shop's automatic helper. It uses fixed rules and the shop's own data, so it never makes up a price or a promise. */
export type Reply = { text: string; watches?: { slug: string; name: string; price: number; image: string | null; color?: string; soldOut?: boolean }[]; links?: { href: string; label: string }[]; orderNo?: string };
/** The language of this message. A number or a single name has none, so then the language from before stays. */
export function isUrdu(text: string, before = false) {
  const words = text.toLowerCase().split(/[^a-z]+/), english = words.some((w) => ENGLISH.has(w));
  // "to" is a word in both languages.
  if (words.some((w) => URDU.has(w) && !(w === "to" && english))) return true;
  return english ? false : before;
}
const ENGLISH = new Set("the are you what which how does can could i my we it show want need have has when where who why there any under with for from hello hi thanks thank please".split(" "));

const URDU = new Set("kya hai hain kaise kesy kaisay kitna kitne kitni ghari ghariyan kahan mujhe chahiye chahye kab karna mein mera meri ka ki ko koi aur nahi ap aap dikhao dikhayen batao btao sasti sasta acha achi salam assalam hazar kr to wapsi wapas wapis kharab nikli khareedna kharidna mangwani mangwana paise paisay kahan tak wali wala milega milegi milta milti".split(" "));
const SHOPPING = new Set("watch watches ghari ghariyan ghadi show suggest recommend best new latest cheap cheapest sasti sasta gift tohfa price prices qeemat stock available mojood".split(" "));
const TRACKING = new Set("track tracking status parcel kahan where".split(" "));

/** Understands 30000, 30,000, 30k and "30 hazar". */
export function budget(text: string): number | null {
  const m = /(?:^|\s|rs\.?)(\d{1,3}(?:,\d{3})+|\d{1,7})\s*(k|hazar|hazaar|thousand|lakh|lac)?\b/.exec(text);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, "")) * (m[2] ? (/^la/.test(m[2]) ? 100000 : 1000) : 1);
  return n >= 1000 && n <= 9_999_999 ? n : null;
}

/** Words found in many questions count less than words that name one topic. */
const COMMON = new Set("order pay payment when time change".split(" "));

const card = (p: ShopProduct, color?: string) => ({ slug: p.slug, name: p.name, price: p.price, image: photosFor(p, color ?? p.colors[0] ?? "")[0] ?? null, color, soldOut: p.stock === 0 });

export async function answer(message: string, before: { orderNo?: string; urdu?: boolean } = {}): Promise<Reply> {
  const text = message.toLowerCase().slice(0, 300), words = text.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const has = (set: Set<string>) => words.some((w) => set.has(w));
  const ur = isUrdu(text, before.urdu), say = (en: string, roman: string) => (ur ? roman : en);
  const s = await getSettings();
  const contact = s.whatsapp ? [{ href: whatsappLink(s.whatsapp, "Hello, I have a question."), label: "WhatsApp" }] : [{ href: "/contact", label: say("Contact us", "Rabta karein") }];

  // 1. An order's status. It needs the order number and the phone together, like the My orders page.
  const phone = /(?:\+?92|0)\s?3\d{2}[\s-]?\d{7}/.exec(text)?.[0];
  const orderNo = /\bws-?([a-z0-9]{7})\b/.exec(text)?.[1]?.toUpperCase().replace(/^/, "WS-") ?? (phone ? before.orderNo : undefined);
  if (orderNo && phone) {
    const r = await trackOrder(orderNo, phone);
    if (!r) return { text: say("No order matches that number and phone. Please check both.", "Is order number aur mobile number ka koi order nahi mila. Dono dobara check karein."), links: [{ href: "/track", label: "My orders" }] };
    const [en, roman] = STATUS_NOTE[r.order.status];
    return { text: `${r.order.order_no}: ${STATUS_LABEL[r.order.status]}. ${say("Total", "Kul raqam")} ${money(r.order.total)}. ${say(en, roman)}`.trim() };
  }
  if (orderNo) return { text: say("Now write the mobile number you ordered with.", "Ab wo mobile number likhein jis se order kiya tha."), orderNo };
  if (phone) return { text: say("Please also write your order number. It looks like WS-7K2M9QA.", "Order number bhi likhein. Wo aisa hota hai: WS-7K2M9QA.") };
  const best = faqs(s).map((f) => ({ f, n: words.reduce((n, w) => n + (f.words.includes(w) ? (COMMON.has(w) ? 1 : 2) : 0), 0) })).sort((a, b) => b.n - a.n)[0];
  if (has(TRACKING) || (best.n < 2 && /\b(my|mera) order\b/.test(text))) return { text: say("Write your order number, for example WS-7K2M9QA.", "Apna order number likhein, jaise WS-7K2M9QA."), links: [{ href: "/track", label: "My orders" }] };

  // 2. A watch asked for by its name.
  const named = await productsNamedIn(text);
  if (named.length && !best.n) {
    const p = named[0];
    return { text: say(`${p.name} is ${money(p.price)}. ${p.stock ? "It is in stock." : "It is sold out."}`, `${p.name} ki qeemat ${money(p.price)} hai. ${p.stock ? "Stock mein hai." : "Abhi khatam hai."}`), watches: named.map((x) => card(x)) };
  }

  // 3. Shopping by type, colour, movement or budget.
  const max = budget(text), category = words.map((w) => (Object.hasOwn(CATEGORY_WORDS, w) ? CATEGORY_WORDS[w] : undefined)).find(Boolean);
  const color = colorIn(text);
  const q = words.includes("automatic") ? "automatic" : words.includes("leather") ? "leather" : undefined;
  const wants = Boolean(max || category || color || q);
  if (!best.n && (wants || has(SHOPPING))) {
    const f = { category, color, q, max: max ? String(max) : undefined, sort: /cheap|sast/.test(text) ? "price-low" : undefined };
    const [r, inStock] = await Promise.all([findProducts(f), findProducts(f, { inStock: true })]);
    const href = `/products?${new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => Boolean(e[1])))}`;
    if (!r.total) return { text: say("I found no watch like that right now. Try a higher price or another colour.", "Abhi aisi koi watch nahi mili. Thori zyada qeemat ya koi aur rang dekhein."), links: [{ href: "/products", label: say("See all watches", "Sab watches dekhein") }] };
    const found = inStock.total ? say("Here is what we have:", "Ye dekhein:")
      : wants ? say("These match, but they are sold out right now:", "Ye milti hain, lekin abhi khatam hain:") : say("Every watch is sold out right now. These are some of them:", "Abhi sab watches khatam hain. In mein se kuch ye hain:");
    return { text: found, watches: (inStock.total ? inStock : r).products.slice(0, 3).map((p) => card(p, color)), links: [{ href, label: say(`See all ${r.total}`, `Sab ${r.total} dekhein`) }] };
  }

  // 4. A question from the FAQ.
  if (best.n) return { text: ur ? best.f.ur : best.f.a };
  if (/\b(hi|hello|hey|salam|assalam|aoa|asalam)\b/.test(text)) return { text: say("Hello! Ask me about a watch, delivery, payment or your order.", "Walaikum assalam! Watch, delivery, payment ya apne order ke baare mein poochein.") };
  if (/\b(thanks|thank|shukriya|ok|okay)\b/.test(text)) return { text: say("You are welcome.", "Koi baat nahi.") };
  return { text: say("I do not know that one. I can find watches, explain payment and delivery, or check an order.", "Is ka jawab mere paas nahi. Main watch dhoond sakta hun, payment aur delivery bata sakta hun, ya order check kar sakta hun."), links: [...contact, { href: "/faq", label: say("Common questions", "Aam sawal") }] };
}
