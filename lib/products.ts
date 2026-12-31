import { cache } from "react";
import { query } from "./db.ts";
import { NOW_PRICE, PRICED, SALE_ON } from "./prices.ts";
import { COLORS, isCategory, money, type Category, type Product, type Settings, type ShopProduct } from "./shared.ts";

export const PER_PAGE = 24;
export type ShopFilters = { q?: string; category?: string; color?: string; min?: string; max?: string; sort?: string; page?: string; /** "1" = only watches with a lower price now */ sale?: string };

const SORT: Record<string, string> = {
  newest: "created_at desc, id",
  "price-low": `${NOW_PRICE} asc, id`,
  "price-high": `${NOW_PRICE} desc, id`,
};
/** Understands 20000, 20,000 and Rs 20,000. */
const amount = (v?: string) => { const n = (v ?? "").replace(/rs\.?|\/-|[\s,]/gi, ""); return /^\d{1,8}$/.test(n) ? Number(n) : null; };
/** Words customers use for a category, in English and Roman Urdu. Also used by the helper. */
export const CATEGORY_WORDS: Record<string, Category> = {
  men: "men", mens: "men", man: "men", gents: "men", mard: "men", mardana: "men", husband: "men",
  women: "women", womens: "women", woman: "women", ladies: "women", lady: "women", girls: "women", larki: "women", zanana: "women", wife: "women",
  smart: "smart", smartwatch: "smart", smartwatches: "smart", digital: "smart", sports: "sports", sport: "sports", sporty: "sports",
};
const COLOR_WORDS = new Set(COLORS.flatMap((c) => c.name.toLowerCase().split(" ")));
/** Words that say nothing about which watch. */
const EMPTY_WORDS = new Set("watch watches ghari ghariyan for with a an the in and".split(" "));
const TEXT = "(name || ' ' || brand || ' ' || movement || ' ' || strap || ' ' || category || ' ' || array_to_string(colors, ' '))";

/** A watch with its average rating. Only what the shop shows, because these rows reach the customer's browser. */
const CARD = `id, slug, name, category, brand, movement, strap, dial_size, water_resistance, warranty, description, stock, images, colors, photo_colors, gift_box, sale_price, ${PRICED}, (select avg(rating)::float8 from reviews r where r.product_id = products.id and r.visible) as rating,
  (select count(*)::int from reviews r where r.product_id = products.id and r.visible) as reviews`;

export async function findProducts(f: ShopFilters, only: { inStock?: boolean } = {}) {
  const where = ["active"], params: unknown[] = [];
  const add = (sql: (n: string) => string, v: unknown) => { params.push(v); where.push(sql(`$${params.length}`)); };
  for (const word of (f.q ?? "").trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6)) {
    const plain = word.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^gray$/, "grey"), kind = Object.hasOwn(CATEGORY_WORDS, plain) ? CATEGORY_WORDS[plain] : undefined;
    if (EMPTY_WORDS.has(plain)) continue;
    // Whole words only: "men" is also inside "women", and "red" inside many words.
    if (kind === "men" || kind === "women") add((n) => `(category = '${kind}' or name ~* ${n})`, `\\m${plain}\\M`);
    else if (COLOR_WORDS.has(plain)) add((n) => `${TEXT} ~* ${n}`, `\\m${plain}\\M`);
    else add((n) => `(${kind ? `category = '${kind}' or ` : ""}${TEXT} ilike ${n})`, `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  }
  if (isCategory(f.category)) add((n) => `category = ${n}`, f.category);
  if (COLORS.some((c) => c.name === f.color)) add((n) => `${n} = any(colors)`, f.color);
  if (f.sale === "1") where.push(`${NOW_PRICE} < price`);
  if (only.inStock) where.push("stock > 0");
  let min = amount(f.min), max = amount(f.max);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  if (min !== null) add((n) => `${NOW_PRICE} >= ${n}::int`, min);
  if (max !== null) add((n) => `${NOW_PRICE} <= ${n}::int`, max);
  const sql = where.join(" and ");
  const [{ total }] = await query<{ total: number }>(`select count(*)::int as total from products where ${sql}`, params);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, amount(f.page) ?? 1));
  const order = Object.hasOwn(SORT, f.sort ?? "") ? SORT[f.sort!] : SORT.newest;
  const products = await query<ShopProduct>(
    `select ${CARD} from products where ${sql} order by ${order} limit ${PER_PAGE} offset ${(page - 1) * PER_PAGE}`, params);
  return { products, total, page, pages, /** The prices really used. */ min, max };
}

export const newestProducts = (limit: number) =>
  query<ShopProduct>(`select ${CARD} from products where active order by created_at desc, id limit $1::int`, [limit]);
/** The large watches on the home page: the ones ticked in admin, then the newest. */
export const featuredProducts = (limit: number) =>
  query<ShopProduct>(`select ${CARD} from products where active and stock > 0 and cardinality(images) > 0 order by featured desc, created_at desc, id limit $1::int`, [limit]);
export const categoryCounts = async (): Promise<Record<string, number>> =>
  Object.fromEntries((await query<{ category: string; n: number }>("select category, count(*)::int as n from products where active group by category")).map((r) => [r.category, r.n]));

/** A round price that several men's watches stay under, for the first question the helper suggests. Null without men's watches. */
export async function menBudget() {
  const all = await query<{ price: number; stock: number }>(`select ${NOW_PRICE} as price, stock from products where active and category = 'men' order by 1`);
  const now = all.filter((p) => p.stock > 0), prices = (now.length ? now : all).map((p) => p.price);
  if (!prices.length) return null;
  const middle = Math.max(1000, prices[Math.floor(prices.length / 2)]), step = 10 ** Math.floor(Math.log10(middle)) / 2;
  return Math.ceil(middle / step) * step;
}

const BANDS = [[0, 5000], [5001, 6500], [6501, 0]];
export async function priceBands() {
  const prices = (await query<{ price: number }>(`select ${NOW_PRICE} as price from products where active`)).map((r) => r.price);
  return BANDS.map(([min, max]) => ({
    label: !min ? `Up to ${money(max)}` : max ? `${money(min - 1)} to ${max.toLocaleString("en-US")}` : `Above ${money(min - 1)}`,
    href: `/products?${new URLSearchParams({ ...(min && { min: String(min) }), ...(max && { max: String(max) }) })}`,
    count: prices.filter((p) => p >= min && (!max || p <= max)).length,
  })).filter((b) => b.count);
}
export const productBySlug = async (slug: string) =>
  (await query<ShopProduct>(`select ${CARD} from products where slug = $1 and active`, [slug]))[0];
export const relatedProducts = (p: Pick<Product, "id" | "category">) =>
  query<ShopProduct>(`select ${CARD} from products where active and id <> $1 order by (category = $2) desc, created_at desc limit 4`, [p.id, p.category]);
/** Watches named in this text, the longest name first. */
export const productsNamedIn = (text: string) =>
  query<ShopProduct>(`select ${CARD} from products where active and position(lower(name) in $1) > 0 order by length(name) desc limit 3`, [text]);
/** For the sale page in admin. */
export const onSale = () => query<ShopProduct>(`select ${CARD} from products where active and ${NOW_PRICE} < price order by name`);
export const saleCount = async () => (await query<{ n: number }>(`select count(*)::int as n from products where active and ${NOW_PRICE} < price`))[0].n;
export const productsById = (ids: string[]) =>
  query<ShopProduct>(`select ${CARD} from products where active and id = any($1::uuid[])`, [ids]);
/** Read once per page, however many parts of the page need it. */
export const getSettings = cache(async () => (await query<Settings>(`select *, sale_starts::text as sale_starts, sale_ends::text as sale_ends, ${SALE_ON} as sale_on, exists (select 1 from products where active and gift_box) as gift_boxes from settings s where id = 1`))[0]);
