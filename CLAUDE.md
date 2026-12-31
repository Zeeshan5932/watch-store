@AGENTS.md

# Azvora Collection
Online watch shop for Pakistan (cash on delivery) with a private admin panel. Next.js App Router, TypeScript, Tailwind 4, Postgres.

## Commands
- `npm run dev` starts http://localhost:3000, admin at /admin (login in `.env.local`)
- `npm test` runs order, stock and search tests on an in-memory database
- `npm run typecheck`, `npm run build`
- Stop `npm run dev` before opening `data/db` from another process. The local database allows one process.

## Where things are
- `app/(shop)` customer pages, `app/admin` admin pages and `actions.ts`
- `lib/db.ts` database: local PGlite in `data/` when `DATABASE_URL` is empty, otherwise Supabase. Same SQL for both.
- `lib/orders.ts` placing orders, stock and status changes. `lib/storage.ts` watch photos. `lib/reviews.ts` reviews (delivered orders only). `lib/customers.ts` CRM: customers are built from orders (one phone number = one customer), only labels, reminders and notes are stored. `lib/faq.ts` FAQ answers, also used by the chat helper in `lib/helper.ts` (fixed rules, no AI service). `lib/shared.ts` types, categories, store name. `lib/my-orders.ts` the orders of this browser (cookie with order tokens), shown on `/track`. `lib/stats.ts` tables on the dashboard. `lib/spam.ts` + `components/trap.tsx` hidden field against form robots, `lib/rate-limit.ts` limits per connection. `components/analytics.tsx` visit counting (only on Vercel; switched on in the Vercel project under Analytics), `visitAddress()` keeps order keys out of it.
- `db/schema.sql` tables, `db/samples.json` sample watches (added only when a local database is first created). `npm run samples` adds missing ones later, `npm run samples:replace` swaps the old drawn ones
- `lib/lists.ts` saved watches (`/saved`, with a compare table) and recently seen ones. Only ids are kept in the browser, `/api/watches` gives the rest.
- `components/running-dial.tsx` the two running clocks on the home page (time in Pakistan)
- `app/manifest.ts`, `public/sw.js`, `public/offline.html`, `public/app` (icons), `components/install-app.tsx` make the shop installable (after changing the offline page, raise the number in `sw.js`). The service worker stores only the offline page, never prices, stock or orders. It runs only in the built website.
- `components/logo.tsx` the silver logo from `public/logo`. It needs a dark background.
- `app/globals.css` colours (pearl page, navy `bg-night`/`bg-band`/`.deep` parts that turn everything inside them light on dark, gold as accent, `.soft` = blue tint, `.lit` = thin edge on watch photos, `:root:has(.admin)` = admin panel), buttons and all animations
- `public/photos/box-*.webp` the gift box (a 3D design, shown for watches with `gift_box`)
- `public/photos` home and shop banners (one wide photo per category), `public/samples` sample watch photos (4:5)

## Rules
- Live settings are in `.env.live`, read only by `npm run db:setup`. `next.config.ts` sets `HOSTED_ON` and `SITE_URL` while building.
- Every admin page and action must call `requireAdmin()` first (owner only), or `requireAccess("orders")` / `requireAccess("orders_edit")` for what the owner may give to staff (list in `lib/access.ts`). Payments, settings, staff and every delete stay owner only. The owner's login is in the environment, colleagues are in the `staff` table (`lib/staff.ts`).
- Prices, totals and stock are always decided on the server, inside one transaction. Never trust the browser.
- `db/schema.sql` runs on every start. New columns go at its end with `add column if not exists`.
- `products.photo_colors` says which colour each photo shows. Always pick photos with `photosFor()`.
- Cash on delivery only. Easypaisa and JazzCash were removed; their columns stay for old orders.
- The price a customer pays is `NOW_PRICE` in `lib/prices.ts` (normal price, `products.sale_price`, or the sale in `settings`: the lowest). Read products for the shop through `lib/products.ts`, never `select price` directly. Its rows (`ShopProduct`) hold only what customers may see.
- Prices are whole rupees. Times are shown in Asia/Karachi.
- Animations are CSS only and must respect `prefers-reduced-motion`. Keep checkout and admin plain.
- `data/`, `.env.local` and `.env.live` hold real data and secrets. Never commit or delete them without asking.
