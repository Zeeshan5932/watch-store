create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('men','women','smart','sports')),
  brand text not null default '',
  movement text not null default '',
  strap text not null default '',
  dial_size text not null default '',
  water_resistance text not null default '',
  warranty text not null default '',
  description text not null default '',
  price integer not null check (price > 0),
  stock integer not null default 0 check (stock >= 0),
  images text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists products_shop on products (active, created_at desc);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  token text not null unique,
  request_key text not null unique,
  name text not null,
  phone text not null,
  address text not null,
  city text not null,
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  status text not null default 'pending'
    check (status in ('pending','confirmed','shipped','delivered','cancelled','returned')),
  stock_restored boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orders_recent on orders (created_at desc);
create index if not exists orders_phone on orders (phone, status);

-- The product name and price are copied here, so old orders stay correct
-- after a product is edited or deleted.
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  price integer not null check (price >= 0)
);
create index if not exists order_items_order on order_items (order_id);
create index if not exists order_items_product on order_items (product_id);

create table if not exists settings (
  id integer primary key default 1 check (id = 1),
  delivery_fee integer not null default 250 check (delivery_fee >= 0),
  free_delivery_over integer not null default 0 check (free_delivery_over >= 0),
  whatsapp text not null default '',
  email text not null default ''
);
insert into settings (id) values (1) on conflict do nothing;

create table if not exists rate_limits (
  key text primary key,
  hits integer not null,
  reset_at timestamptz not null
);

-- Supabase exposes public tables through its own web API. Row level security
-- with no policies blocks that; the website connects as the owner instead.
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table settings enable row level security;
alter table rate_limits enable row level security;

-- Added later. "if not exists" makes this safe to run on a database that already has data.
alter table products add column if not exists colors text[] not null default '{}';
alter table order_items add column if not exists color text not null default '';
alter table orders add column if not exists payment_method text not null default 'cod' check (payment_method in ('cod','easypaisa','jazzcash'));
alter table orders add column if not exists payment_ref text not null default '';
alter table orders add column if not exists paid boolean not null default false;
create unique index if not exists orders_payment_ref on orders (payment_method, payment_ref) where payment_ref <> '';
alter table settings add column if not exists easypaisa_name text not null default '';
alter table settings add column if not exists easypaisa_number text not null default '';
alter table settings add column if not exists jazzcash_name text not null default '';
alter table settings add column if not exists jazzcash_number text not null default '';

-- One review per watch per delivered order.
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, order_id)
);
alter table reviews enable row level security;

-- Watches the owner wants first on the home page.
alter table products add column if not exists featured boolean not null default false;

-- Which colour a photo shows: {"/uploads/x.webp": "Silver"}. A photo that is not listed fits every colour.
alter table products add column if not exists photo_colors jsonb not null default '{}';

-- Colleagues with their own login. The owner's login stays in the environment variables.
create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  can_edit boolean not null default false,
  created_at timestamptz not null default now()
);
alter table staff enable row level security;
-- Names are copied, so they stay after a colleague is removed.
alter table products add column if not exists added_by text not null default '';
alter table products add column if not exists changed_by text not null default '';
alter table products add column if not exists changed_at timestamptz;

-- The shop promises a WhatsApp photo of the customer's own watch before it is sent.
alter table settings add column if not exists photo_promise boolean not null default true;
alter table orders add column if not exists photo_sent_at timestamptz;

-- Not used any more: the "See it on your wrist" view was removed. Kept so that saved positions are not lost.
alter table products add column if not exists wrist_marks jsonb not null default '{}';

-- The watch comes in a gift box.
alter table products add column if not exists gift_box boolean not null default false;
-- Full links to the shop's own pages. Empty ones are not shown.
alter table settings add column if not exists instagram text not null default '';
alter table settings add column if not exists facebook text not null default '';
alter table settings add column if not exists tiktok text not null default '';

-- What the owner writes about a customer. The customer list itself comes from the orders, one customer per phone number.
create table if not exists customers (
  phone text primary key,
  label text not null default '' check (label in ('','vip','careful')),
  follow_up date,
  follow_up_about text not null default ''
);
create table if not exists customer_notes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists customer_notes_phone on customer_notes (phone, created_at desc);
alter table customers enable row level security;
alter table customer_notes enable row level security;

-- What each colleague may open: "orders" = look, "orders_edit" = also change. See SECTIONS in lib/access.ts. can_edit is the old setting.
alter table staff add column if not exists access text[];
update staff set access = case when can_edit then '{watches,watches_edit}'::text[] else '{watches}'::text[] end where access is null;

-- Lower prices. sale_price is for one watch. The sale in settings lowers all watches, or one category, by a percentage.
alter table products add column if not exists sale_price integer check (sale_price > 0);
alter table settings add column if not exists sale_name text not null default '';
alter table settings add column if not exists sale_percent integer not null default 0 check (sale_percent between 0 and 90);
alter table settings add column if not exists sale_category text not null default '' check (sale_category in ('','men','women','smart','sports'));
alter table settings add column if not exists sale_starts date;
alter table settings add column if not exists sale_ends date;
-- The normal price when the watch was sold for less. "price" is always what the customer paid.
alter table order_items add column if not exists full_price integer;
-- The wallet columns are not used any more (cash on delivery only). Kept for old orders.
