// The price a customer pays now, as SQL. Every place that shows or charges a price uses this, so they always agree.
export const TODAY = "(now() at time zone 'Asia/Karachi')::date";
/** For a settings row called "s". The last day is still part of the sale. */
export const SALE_ON = `(s.sale_percent > 0 and (s.sale_starts is null or s.sale_starts <= ${TODAY}) and (s.sale_ends is null or s.sale_ends >= ${TODAY}))`;
/** For the products table. The lowest of: normal price, the watch's own sale price, the sale (rounded down to 10 rupees). They are never added up. */
export const NOW_PRICE = `least(products.price, products.sale_price, (select greatest(1, products.price::bigint * (100 - s.sale_percent) / 1000 * 10)::int
  from settings s where s.id = 1 and ${SALE_ON} and s.sale_category in ('', products.category)))`;
/** After "select *": price becomes what the customer pays, was the normal price when it is lower now. */
export const PRICED = `${NOW_PRICE} as price, case when ${NOW_PRICE} < products.price then products.price end as was`;
