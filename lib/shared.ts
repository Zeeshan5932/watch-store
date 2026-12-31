// Safe to use in both server and browser code.
export const STORE_NAME = "Azvora Collection";
/** Pictures of the shop's gift box. Replace the files with photos of the real box, same names. */
export const BOX_PHOTO = "/photos/box-closed.webp", BOX_OPEN = "/photos/box-open.webp";
export const LOW_STOCK = 3;
export const MAX_IMAGES = 12;

export const CATEGORIES = [
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "smart", label: "Smart" },
  { id: "sports", label: "Sports" },
] as const;
export type Category = (typeof CATEGORIES)[number]["id"];
export const isCategory = (v: unknown): v is Category => CATEGORIES.some((c) => c.id === v);
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "returned";
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};
/** What the customer reads about each status, in English and Roman Urdu. */
export const STATUS_NOTE: Record<OrderStatus, [string, string]> = {
  pending: ["We will call you to confirm it.", "Hum confirm karne ke liye call karenge."],
  confirmed: ["We are getting it ready to send.", "Bhejne ki tayari ho rahi hai."],
  shipped: ["It is on its way to you.", "Ye aap ki taraf rawana hai."],
  delivered: ["You can write a review on the watch page.", "Aap watch ke page par review likh sakte hain."],
  cancelled: ["Contact us if this is a mistake.", "Agar ghalti se hua hai to rabta karein."],
  returned: ["The watch came back to us.", "Watch hamare paas wapas aa gayi hai."],
};
/** Which status an order may move to next. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export type Product = {
  id: string; slug: string; name: string; category: Category; brand: string; movement: string;
  strap: string; dial_size: string; water_resistance: string; warranty: string; description: string;
  price: number; stock: number; images: string[]; colors: string[]; photo_colors: Record<string, string>; added_by: string; changed_by: string; changed_at: string | null; active: boolean; featured: boolean; gift_box: boolean; created_at: Date; sale_price: number | null;
  /** The normal price, when the customer pays less now. Only in shop lists and the watch page. */
  was?: number | null;
  /** Only filled in for shop lists and the watch page. */
  rating?: number | null; reviews?: number;
};
/** What the shop pages get. The rest is for the admin panel and never reaches the customer's browser. */
export type ShopProduct = Omit<Product, "added_by" | "changed_by" | "changed_at" | "created_at" | "active" | "featured">;
/** What a watch card and the comparison show. */
export type CardProduct = Omit<ShopProduct, "brand" | "description" | "sale_price">;
/** Colours the shop can offer. Add a line here to offer another one. */
export const COLORS = [
  { name: "Black", hex: "#17181b" }, { name: "Silver", hex: "#c9ccd1" }, { name: "Gold", hex: "#c9a04e" }, { name: "Rose gold", hex: "#cf9379" },
  { name: "White", hex: "#ffffff" }, { name: "Grey", hex: "#7c8087" }, { name: "Blue", hex: "#24406f" }, { name: "Green", hex: "#24523d" },
  { name: "Brown", hex: "#6b4327" }, { name: "Red", hex: "#a02a25" },
];
/** The shop's colour named in this text, "rose gold" before "gold". */
export const colorIn = (text: string) =>
  [...COLORS].sort((a, b) => b.name.length - a.name.length).find((c) => new RegExp(`\\b${c.name.toLowerCase()}\\b`).test(text.toLowerCase().replace(/\bgray\b/g, "grey")))?.name;
/** The photos for one colour first, then the ones that fit every colour. Without a photo in that colour, the other photos stay. */
export function photosFor(p: Pick<Product, "images" | "photo_colors">, color: string) {
  const own = p.images.filter((u) => color && p.photo_colors[u] === color), any = p.images.filter((u) => !p.photo_colors[u]);
  return own.length || any.length ? [...own, ...any] : p.images;
}
export const colorHex = (name: string) => COLORS.find((c) => c.name === name)?.hex ?? "#999999";

/** Not offered any more: customers pay cash on delivery only. Kept so that old orders still show how they were to be paid. */
export const WALLETS = ["easypaisa", "jazzcash"] as const;
export type Wallet = (typeof WALLETS)[number];
export type PayMethod = "cod" | Wallet;
export const PAY_LABEL: Record<PayMethod, string> = { cod: "Cash on delivery", easypaisa: "Easypaisa", jazzcash: "JazzCash" };
export const isWallet = (m: unknown): m is Wallet => WALLETS.includes(m as Wallet);

export const SOCIAL = [
  { id: "instagram", label: "Instagram", hosts: ["instagram.com"], page: "https://www.instagram.com/", example: "azvora or the full link" },
  { id: "facebook", label: "Facebook", hosts: ["facebook.com", "fb.com"], page: "https://www.facebook.com/", example: "azvora or the full link" },
  { id: "tiktok", label: "TikTok", hosts: ["tiktok.com"], page: "https://www.tiktok.com/@", example: "azvora or the full link" },
] as const;
export type SocialId = (typeof SOCIAL)[number]["id"];
/** Turns "@azvora", "azvora" or a pasted link into a full link to that website. Null when it is something else. */
export function socialLink(id: SocialId, input: string): string | null {
  const { hosts, page } = SOCIAL.find((x) => x.id === id)!, v = input.trim();
  if (!v) return "";
  if (/^@?[\w.-]{2,60}$/.test(v) && !hosts.some((h) => v.toLowerCase().endsWith(h))) return page + v.replace(/^@/, "");
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`), host = u.hostname.toLowerCase();
    if (u.username || u.port || u.pathname.length < 2 || !hosts.some((h) => host === h || host.endsWith(`.${h}`))) return null;
    // Facebook pages without a name use ?id=. Everything else after ? only tracks where the link was copied.
    const pageId = id === "facebook" && u.pathname === "/profile.php" ? u.searchParams.get("id") : null;
    return `https://${host}${u.pathname}${pageId ? `?id=${encodeURIComponent(pageId)}` : ""}`;
  } catch { return null; }
}

export type Settings = { delivery_fee: number; free_delivery_over: number; whatsapp: string; email: string; /** Send a WhatsApp photo of the watch before shipping. */ photo_promise: boolean;
  sale_name: string; sale_percent: number; sale_category: "" | Category; /** "2027-01-05" */ sale_starts: string | null; sale_ends: string | null; /** The sale runs today. */ sale_on: boolean; /** At least one watch in the shop comes in a gift box. */ gift_boxes: boolean } & Record<SocialId, string>;
export type Order = {
  id: string; order_no: string; token: string; name: string; phone: string; address: string; city: string;
  subtotal: number; delivery_fee: number; total: number; status: OrderStatus; stock_restored: boolean; created_at: Date;
  payment_method: PayMethod; payment_ref: string; paid: boolean; photo_sent_at: Date | null;
};
export type OrderItem = { id: string; product_id: string | null; product_name: string; color: string; quantity: number; price: number; /** The normal price, when it was sold for less. */ full_price: number | null; slug?: string | null };
export type Review = { id: string; name: string; rating: number; body: string; visible: boolean; created_at: Date };

/** How much less the customer pays, in percent. 0 when there is no lower price. */
export const percentOff = (p: { price: number; was?: number | null }) => (p.was && p.was > p.price ? Math.floor(((p.was - p.price) * 100) / p.was) : 0);
/** "20% off all watches until 5 Jan 2027" */
export const saleText = (s: Settings) => `${s.sale_percent}% off ${s.sale_category ? collectionName(s.sale_category) : "all watches"}${s.sale_ends ? ` until ${formatDay(`${s.sale_ends}T12:00:00Z`)}` : ""}`;

export const money = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

export function deliveryFee(subtotal: number, s: Pick<Settings, "delivery_fee" | "free_delivery_over">) {
  return s.free_delivery_over > 0 && subtotal >= s.free_delivery_over ? 0 : s.delivery_fee;
}

/** Turns 0300 1234567, +92 300 1234567 or 923001234567 into 03001234567. Returns null if it is not a Pakistani mobile number. */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[\s()+.-]/g, "");
  if (d.startsWith("0092")) d = d.slice(4);
  else if (d.startsWith("92")) d = d.slice(2);
  if (d.startsWith("3")) d = "0" + d;
  return /^03\d{9}$/.test(d) ? d : null;
}

export type CustomerFields = { name: string; phone: string; address: string; city: string };
export type FieldErrors = Partial<Record<keyof CustomerFields, string>>;
const letters = (s: string) => s.match(/\p{L}/gu)?.length ?? 0;
/** Web addresses never belong in a name, address or review. Almost every spam message has one. */
export const hasLink = (s: string) => /https?:|www\.|<\s*a\b|\[url/i.test(s);
/** The checkout form uses this while typing, and the server again before it saves an order. Urdu letters are fine. */
export function checkCustomer(i: CustomerFields): FieldErrors {
  const e: FieldErrors = {};
  const len = (s: string) => s.trim().length;
  if (len(i.name) < 3 || len(i.name) > 80 || letters(i.name) < 2 || hasLink(i.name)) e.name = "Enter your full name.";
  if (!normalizePhone(i.phone)) e.phone = "Enter a Pakistani mobile number, like 0300 1234567.";
  if (len(i.address) < 10 || len(i.address) > 300 || letters(i.address) < 3 || hasLink(i.address)) e.address = "Enter your full address: house, street and area.";
  if (len(i.city) < 2 || len(i.city) > 60 || letters(i.city) < 2 || hasLink(i.city)) e.city = "Enter your city.";
  return e;
}

/** The address of a visit as the statistics may see it. Order pages have a private key in their address, so they are never counted, and what people search for is left out. */
export function visitAddress(url: string): string | null {
  const u = new URL(url);
  return /^\/(order|admin)(\/|$)/.test(u.pathname) ? null : u.origin + u.pathname;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });
export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
const dayFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Karachi" });
export const formatDay = (d: Date | string) => dayFmt.format(new Date(d));
export const isUuid = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export const whatsappLink = (phone: string, text: string) =>
  `https://wa.me/92${phone.slice(1)}?text=${encodeURIComponent(text)}`;

/** "Men's watches", "Smart watches" */
export const collectionName = (id: Category) => (id === "men" ? "Men’s" : id === "women" ? "Women’s" : categoryLabel(id)) + " watches";
