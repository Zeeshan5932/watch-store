import { randomBytes, randomInt } from "node:crypto";
import { query, tx } from "./db.ts";
import {
  deliveryFee, isUuid, isWallet, NEXT_STATUS, normalizePhone, PAY_LABEL, payMethods,
  type Order, type OrderItem, type OrderStatus, type PayMethod, type Product, type Settings,
} from "./shared.ts";

/** An error whose message is safe to show to the customer. */
export class UserError extends Error {}

export type OrderInput = {
  name: string; phone: string; address: string; city: string;
  items: { id: string; qty: number; color?: string }[];
  payment?: PayMethod;
  /** The total the customer saw. If it is out of date, they are asked to look again. */
  expectedTotal: number;
  /** Same key = same order, so a double tap never orders twice. */
  requestKey: string;
};
export type FieldErrors = Partial<Record<"name" | "phone" | "address" | "city", string>>;

export function checkCustomer(i: Pick<OrderInput, "name" | "phone" | "address" | "city">): FieldErrors {
  const e: FieldErrors = {};
  const len = (s: string) => s.trim().length;
  if (len(i.name) < 3 || len(i.name) > 80) e.name = "Enter your full name.";
  if (!normalizePhone(i.phone)) e.phone = "Enter a Pakistani mobile number, like 0300 1234567.";
  if (len(i.address) < 10 || len(i.address) > 300) e.address = "Enter your full address: house, street and area.";
  if (len(i.city) < 2 || len(i.city) > 60) e.city = "Enter your city.";
  return e;
}

const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O or 1/I/L, so it is easy to read out on a call
const orderNumber = () => "WS-" + Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
const MAX_OPEN_ORDERS = 3;

export async function placeOrder(input: OrderInput): Promise<{ token: string; order_no: string }> {
  if (Object.keys(checkCustomer(input)).length) throw new UserError("Please check your details.");
  const phone = normalizePhone(input.phone)!;
  const { items } = input;
  const valid = Array.isArray(items) && items.length > 0 && items.length <= 50
    && items.every((i) => isUuid(i.id) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 1000)
    && new Set(items.map((i) => `${i.id}|${i.color ?? ""}`)).size === items.length;
  if (!valid) throw new UserError("Your cart is empty or not valid. Please add the watches again.");
  if (!isUuid(input.requestKey)) throw new UserError("Please reload the page and try again.");

  return tx(async (q) => {
    // Orders with the same phone or request wait for each other here.
    await q("select pg_advisory_xact_lock(hashtext($1))", [`order:${phone}`]);
    const [same] = await q<{ token: string; order_no: string }>(
      "select token, order_no from orders where request_key = $1 and phone = $2", [input.requestKey, phone]);
    if (same) return same;

    const [{ open }] = await q<{ open: number }>(
      "select count(*)::int as open from orders where phone = $1 and status = 'pending'", [phone]);
    if (open >= MAX_OPEN_ORDERS) {
      throw new UserError("This phone number already has 3 orders waiting for confirmation. Please contact us first.");
    }

    // "for update" locks these watches, so two buyers cannot both take the last one.
    const products = await q<Product>(
      "select * from products where id = any($1::uuid[]) and active order by id for update", [items.map((i) => i.id)]);
    const lines = items.map((i) => {
      const p = products.find((x) => x.id === i.id);
      if (!p) throw new UserError("A watch in your cart is no longer available. Please remove it and try again.");
      const color = i.color ?? "";
      if (p.colors.length ? !p.colors.includes(color) : color) throw new UserError(`Please choose a colour for ${p.name} again.`);
      // The same watch in two colours shares one stock number.
      const wanted = items.reduce((n, x) => n + (x.id === i.id ? x.qty : 0), 0);
      if (p.stock < wanted) {
        throw new UserError(p.stock === 0 ? `${p.name} has just sold out.` : `Only ${p.stock} of ${p.name} left. Please change the quantity.`);
      }
      return { p, qty: i.qty, color };
    });

    const [settings] = await q<Settings>("select * from settings where id = 1");
    const payment = input.payment ?? "cod";
    if (!payMethods(settings).includes(payment)) throw new UserError("This way to pay is not available now. Please choose another one.");
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const fee = deliveryFee(subtotal, settings);
    if (subtotal + fee !== input.expectedTotal) {
      throw new UserError("A price or the delivery fee has changed. Please check the new total and order again.");
    }

    const [order] = await q<{ id: string; token: string; order_no: string }>(
      `insert into orders (order_no, token, request_key, name, phone, address, city, subtotal, delivery_fee, total, payment_method)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id, token, order_no`,
      [orderNumber(), randomBytes(24).toString("base64url"), input.requestKey, input.name.trim(), phone,
        input.address.trim(), input.city.trim(), subtotal, fee, subtotal + fee, payment]);
    for (const { p, qty, color } of lines) {
      await q("insert into order_items (order_id, product_id, product_name, quantity, price, color) values ($1,$2,$3,$4,$5,$6)",
        [order.id, p.id, p.name, qty, p.price, color]);
      await q("update products set stock = stock - $2 where id = $1", [p.id, qty]);
    }
    return { token: order.token, order_no: order.order_no };
  });
}

export async function changeStatus(id: string, next: OrderStatus): Promise<void> {
  if (!isUuid(id)) throw new UserError("Order not found.");
  await tx(async (q) => {
    const [o] = await q<Order>("select * from orders where id = $1 for update", [id]);
    if (!o) throw new UserError("Order not found.");
    if (!NEXT_STATUS[o.status].includes(next)) throw new UserError(`This order is already ${o.status}. Reload the page.`);
    if (next === "shipped" && isWallet(o.payment_method) && !o.paid) throw new UserError(`Check the ${PAY_LABEL[o.payment_method]} payment and mark it received before you ship.`);
    const restore = (next === "cancelled" || next === "returned") && !o.stock_restored;
    if (restore) {
      await q(`update products p set stock = p.stock + i.n
        from (select product_id, sum(quantity)::int as n from order_items where order_id = $1 group by product_id) i where i.product_id = p.id`, [id]);
    }
    await q("update orders set status = $2, stock_restored = stock_restored or $3 where id = $1", [id, next, restore]);
  });
}

/** The customer sends the transaction ID after paying. Only the shop owner can mark it as received. */
export async function savePaymentRef(token: string, ref: string): Promise<void> {
  const id = ref.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z0-9]{6,30}$/.test(id)) throw new UserError("Enter the transaction ID from your payment message.");
  try {
    const done = await query(`update orders set payment_ref = $2 where token = $1 and payment_method <> 'cod' and not paid
      and status in ('pending','confirmed') returning id`, [token, id]);
    if (!done.length) throw new UserError("This order can no longer be changed. Please contact us.");
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new UserError("This transaction ID was already used for another order.");
    throw e;
  }
}
export async function markPaid(id: string): Promise<void> {
  if (!isUuid(id)) throw new UserError("Order not found.");
  const done = await query("update orders set paid = true where id = $1 and payment_method <> 'cod' and not paid and status not in ('cancelled','returned') returning id", [id]);
  if (!done.length) throw new UserError("This payment cannot be marked now. Reload the page.");
}
/** The owner sent the customer a photo of the watch, or takes that note back. */
export async function markPhoto(id: string, sent: boolean): Promise<void> {
  if (!isUuid(id)) throw new UserError("Order not found.");
  const done = await query("update orders set photo_sent_at = case when $2 then coalesce(photo_sent_at, now()) end where id = $1 and status = 'confirmed' returning id", [id, sent]);
  if (!done.length) throw new UserError("Only a confirmed order can get a photo note. Reload the page.");
}

const withItems = async (order?: Order) => order && {
  order,
  items: await query<OrderItem>(`select i.id, i.product_id, i.product_name, i.color, i.quantity, i.price, p.slug from order_items i
    left join products p on p.id = i.product_id and p.active where i.order_id = $1 order by i.product_name, i.color`, [order.id]),
};
export const orderByToken = async (token: string) => withItems((await query<Order>("select * from orders where token = $1", [token]))[0]);
export const orderById = async (id: string) => (isUuid(id) ? withItems((await query<Order>("select * from orders where id = $1", [id]))[0]) : undefined);
export async function trackOrder(orderNo: string, phone: string) {
  const p = normalizePhone(phone);
  if (!p) return undefined;
  return withItems((await query<Order>("select * from orders where order_no = $1 and phone = $2", [orderNo.trim().toUpperCase(), p]))[0]);
}
