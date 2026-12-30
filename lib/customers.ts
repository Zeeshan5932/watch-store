import { query } from "./db.ts";
import { isUuid, type Order } from "./shared.ts";

/** One customer is one phone number. `id` is their first order, so that no phone number stands in a web address. */
export type Customer = {
  id: string; phone: string; name: string; city: string; address: string; orders: number; delivered: number; back: number; open: number; spent: number; last: Date; first: Date;
  label: "" | "vip" | "careful"; follow_up: string | null; follow_up_about: string; due: boolean;
};
export type Note = { id: string; body: string; created_at: Date };
export const LABELS = { "": "No label", vip: "VIP", careful: "Be careful" } as const;
export const CUSTOMER_LISTS = { all: "All", due: "Follow up now", repeat: "Bought again", vip: "VIP", careful: "Be careful", quiet: "Quiet for 60 days" } as const;
export type CustomerList = keyof typeof CUSTOMER_LISTS;
const WHERE: Record<CustomerList, string> = {
  all: "true", due: "due", repeat: "delivered > 1", vip: "label = 'vip'", careful: "label = 'careful'", quiet: "delivered > 0 and open = 0 and last < now() - interval '60 days'",
};
export const CUSTOMER_PAGE = 50;

const TODAY = "(now() at time zone 'Asia/Karachi')::date";
const ALL = `with c as (
  select o.phone, (array_agg(o.id order by o.created_at, o.id))[1] as id,
    (array_agg(o.name order by o.created_at desc))[1] as name, (array_agg(o.city order by o.created_at desc))[1] as city, (array_agg(o.address order by o.created_at desc))[1] as address,
    count(*)::int as orders, (count(*) filter (where o.status = 'delivered'))::int as delivered, (count(*) filter (where o.status = 'returned'))::int as back,
    (count(*) filter (where o.status in ('pending','confirmed','shipped')))::int as open,
    coalesce(sum(o.total) filter (where o.status = 'delivered'), 0)::float8 as spent, max(o.created_at) as last, min(o.created_at) as first
  from orders o group by o.phone
), list as (
  select c.*, coalesce(m.label, '') as label, to_char(m.follow_up, 'YYYY-MM-DD') as follow_up, coalesce(m.follow_up_about, '') as follow_up_about,
    coalesce(m.follow_up <= ${TODAY}, false) as due
  from c left join customers m on m.phone = c.phone
)`;

export async function listCustomers({ q = "", show = "all", page = 1 }: { q?: string; show?: CustomerList; page?: number }) {
  // 0300 1234567 and +92 300 1234567 both find 03001234567.
  const word = q.trim().slice(0, 80), digits = word.replace(/\D/g, "").replace(/^(0092|92|0)/, "");
  const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;
  return query<Customer & { total: number }>(`${ALL} select *, count(*) over()::int as total from list
    where ${WHERE[show]} and (name || ' ' || city ilike $1 or ($2::text is not null and phone like $2))
    order by ${show === "due" ? "follow_up," : ""} last desc, id limit ${CUSTOMER_PAGE} offset ${(page - 1) * CUSTOMER_PAGE}`,
    [like(word), digits.length > 2 ? like(digits) : null]);
}
export async function customerCounts() {
  const parts = (Object.keys(WHERE) as CustomerList[]).map((k) => `(count(*) filter (where ${WHERE[k]}))::int as "${k}"`);
  return (await query<Record<CustomerList, number>>(`${ALL} select ${parts.join(", ")} from list`))[0];
}
/** Works with the id of any of the customer's orders. */
export async function customerById(id: string) {
  if (!isUuid(id)) return undefined;
  const [c] = await query<Customer>(`${ALL} select * from list where phone = (select phone from orders where id = $1)`, [id]);
  return c;
}
export const customerOrders = (phone: string) => query<Order>("select * from orders where phone = $1 order by created_at desc limit 100", [phone]);
export const customerNotes = (phone: string) => query<Note>("select id, body, created_at from customer_notes where phone = $1 order by created_at desc limit 200", [phone]);
/** The last watch that reached the customer, to ask for a review. */
export const lastDelivered = async (phone: string) =>
  (await query<{ name: string; slug: string }>(`select p.name, p.slug from orders o join order_items i on i.order_id = o.id join products p on p.id = i.product_id and p.active
    where o.phone = $1 and o.status = 'delivered' and not exists (select 1 from reviews r where r.order_id = o.id and r.product_id = p.id) order by o.created_at desc limit 1`, [phone]))[0];

export const saveCustomer = (phone: string, c: Pick<Customer, "label" | "follow_up" | "follow_up_about">) =>
  query(`insert into customers (phone, label, follow_up, follow_up_about) values ($1, $2, $3::date, $4)
    on conflict (phone) do update set label = excluded.label, follow_up = excluded.follow_up, follow_up_about = excluded.follow_up_about`, [phone, c.label, c.follow_up, c.follow_up_about]);
export const addNote = (phone: string, body: string) => query("insert into customer_notes (phone, body) values ($1, $2)", [phone, body]);
export const removeNote = (id: string) => query("delete from customer_notes where id = $1", [id]);
export const followUpDone = (phone: string) => query("update customers set follow_up = null, follow_up_about = '' where phone = $1", [phone]);
