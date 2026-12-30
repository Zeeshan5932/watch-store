import { query } from "./db.ts";
import { NOW_PRICE, TODAY } from "./prices.ts";
import type { OrderStatus } from "./shared.ts";

// Every order counts on the day it was placed (time in Pakistan). Sales are delivered orders only, because cash comes with delivery.
const DAY = "(o.created_at at time zone 'Asia/Karachi')::date";
const GOOD = "o.status not in ('cancelled','returned')";

export type PeriodRow = { name: string; orders: number; watches: number; delivered: number; lost: number; sales: number; average: number };
export const periodStats = () => query<PeriodRow>(`select t.name, count(o.id)::int as orders,
    coalesce(sum(i.n) filter (where ${GOOD}), 0)::int as watches,
    (count(*) filter (where o.status = 'delivered'))::int as delivered,
    (count(*) filter (where o.status in ('cancelled','returned')))::int as lost,
    coalesce(sum(o.total) filter (where o.status = 'delivered'), 0)::float8 as sales,
    coalesce(round(avg(o.total) filter (where o.status = 'delivered')), 0)::float8 as average
  from (values (1, 'Today', ${TODAY}, ${TODAY}), (2, 'Yesterday', ${TODAY} - 1, ${TODAY} - 1), (3, 'Last 7 days', ${TODAY} - 6, ${TODAY}),
    (4, 'This month', date_trunc('month', ${TODAY})::date, ${TODAY}),
    (5, 'Last month', (date_trunc('month', ${TODAY}) - interval '1 month')::date, date_trunc('month', ${TODAY})::date - 1),
    (6, 'All time', '2000-01-01'::date, ${TODAY})) t(place, name, first, last)
  left join orders o on ${DAY} between t.first and t.last
  left join lateral (select sum(quantity) as n from order_items where order_id = o.id) i on true
  group by t.place, t.name order by t.place`);

export type StatusRow = { status: OrderStatus; orders: number; value: number };
export const statusStats = () => query<StatusRow>(`select t.status, count(o.id)::int as orders, coalesce(sum(o.total), 0)::float8 as value
  from unnest(array['pending','confirmed','shipped','delivered','cancelled','returned']) with ordinality t(status, place)
  left join orders o on o.status = t.status group by t.place, t.status order by t.place`);

export type WatchRow = { name: string; id: string | null; sold: number; value: number; stock: number | null; price: number | null };
/** Orders that were not cancelled or returned. A deleted watch stays in the list without stock. */
export const watchStats = (limit = 10) => query<WatchRow>(`with s as (
    select i.product_name as name, (array_agg(i.product_id order by o.created_at desc))[1] as id, sum(i.quantity)::int as sold, sum(i.quantity * i.price)::float8 as value
    from order_items i join orders o on o.id = i.order_id where ${GOOD} group by i.product_name)
  select s.*, products.stock, ${NOW_PRICE} as price from s left join products on products.id = s.id order by s.sold desc, s.value desc, s.name limit $1::int`, [limit]);

export type GroupRow = { name: string; orders: number; value: number };
export const cityStats = (limit = 8) => query<GroupRow>(`select initcap(trim(o.city)) as name, count(*)::int as orders, sum(o.total)::float8 as value
  from orders o where ${GOOD} group by 1 order by orders desc, value desc, name limit $1::int`, [limit]);
