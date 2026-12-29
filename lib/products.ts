import { query } from "./db.ts";
import { COLORS, isCategory, money, type Product, type Settings } from "./shared.ts";

export const PER_PAGE = 24;
export type ShopFilters = { q?: string; category?: string; color?: string; min?: string; max?: string; sort?: string; page?: string };

const SORT: Record<string, string> = {
  newest: "created_at desc, id",
  "price-low": "price asc, id",
  "price-high": "price desc, id",
};
const amount = (v?: string) => (v && /^\d{1,8}$/.test(v) ? Number(v) : null);

/** A watch with its average rating. The names of staff are blanked, because these rows reach the customer's browser. */
const CARD = `*, '' as added_by, '' as changed_by, null as changed_at, (select avg(rating)::float8 from reviews r where r.product_id = products.id and r.visible) as rating,
  (select count(*)::int from reviews r where r.product_id = products.id and r.visible) as reviews`;

export async function findProducts(f: ShopFilters) {
  const where = ["active"], params: unknown[] = [];
  const add = (sql: (n: string) => string, v: unknown) => { params.push(v); where.push(sql(`$${params.length}`)); };
  for (const word of (f.q ?? "").trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6)) {
    add((n) => `(name || ' ' || brand || ' ' || movement || ' ' || strap || ' ' || category) ilike ${n}`, `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  }
  if (isCategory(f.category)) add((n) => `category = ${n}`, f.category);
  if (COLORS.some((c) => c.name === f.color)) add((n) => `${n} = any(colors)`, f.color);
  const min = amount(f.min), max = amount(f.max);
  if (min !== null) add((n) => `price >= ${n}::int`, min);
  if (max !== null) add((n) => `price <= ${n}::int`, max);
  const sql = where.join(" and ");
  const [{ total }] = await query<{ total: number }>(`select count(*)::int as total from products where ${sql}`, params);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, amount(f.page) ?? 1));
  const order = Object.hasOwn(SORT, f.sort ?? "") ? SORT[f.sort!] : SORT.newest;
  const products = await query<Product>(
    `select ${CARD} from products where ${sql} order by ${order} limit ${PER_PAGE} offset ${(page - 1) * PER_PAGE}`, params);
  return { products, total, page, pages };
}

export const newestProducts = (limit: number) =>
  query<Product>(`select ${CARD} from products where active order by created_at desc, id limit $1::int`, [limit]);
/** The large watches on the home page: the ones ticked in admin, then the newest. */
export const featuredProducts = (limit: number) =>
  query<Product>(`select ${CARD} from products where active and stock > 0 and cardinality(images) > 0 order by featured desc, created_at desc, id limit $1::int`, [limit]);
export const categoryCounts = async (): Promise<Record<string, number>> =>
  Object.fromEntries((await query<{ category: string; n: number }>("select category, count(*)::int as n from products where active group by category")).map((r) => [r.category, r.n]));

const BANDS = [[0, 25000], [25001, 40000], [40001, 0]];
export async function priceBands() {
  const prices = (await query<{ price: number }>("select price from products where active")).map((r) => r.price);
  return BANDS.map(([min, max]) => ({
    label: !min ? `Up to ${money(max)}` : max ? `${money(min - 1)} to ${max.toLocaleString("en-US")}` : `Above ${money(min - 1)}`,
    href: `/products?${new URLSearchParams({ ...(min && { min: String(min) }), ...(max && { max: String(max) }) })}`,
    count: prices.filter((p) => p >= min && (!max || p <= max)).length,
  })).filter((b) => b.count);
}
export const productBySlug = async (slug: string) =>
  (await query<Product>(`select ${CARD} from products where slug = $1 and active`, [slug]))[0];
export const relatedProducts = (p: Product) =>
  query<Product>(`select ${CARD} from products where active and id <> $1 order by (category = $2) desc, created_at desc limit 4`, [p.id, p.category]);
export const productsById = (ids: string[]) =>
  query<Product>(`select ${CARD} from products where active and id = any($1::uuid[])`, [ids]);
export const getSettings = async () => (await query<Settings>("select * from settings where id = 1"))[0];
