# Azvora Collection

## Start on your computer
1. Open this folder in VS Code, then open Terminal > New Terminal.
2. Run `npm run dev` and open http://localhost:3000

If PowerShell says that scripts are disabled, use `npm.cmd run dev`.

On a new computer, install Node.js, then run `npm install` and `npm run setup` once.

## Admin panel
Open http://localhost:3000/admin. Your email and password are in the file `.env.local`.
Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` there, save, and restart.

The live website has its own login. Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters) under Environment Variables of your hosting, then deploy again. A new password logs out every old session.

- **Watches:** add, edit, hide or delete. To remove the sample watches, tick "Select all on this page", then "Delete selected". They do not come back.
- **Sample watches again:** stop the site, run `npm run samples`, start it again. It adds missing samples and gives samples without colours their sample colours. Nothing else changes.
- **Old drawn samples:** stop the site, run `npm run samples:replace`. It deletes only watches that still show just the first drawn pictures, and adds the photographed ones.
- **Orders:** call the customer, then Confirm, Shipped, Delivered. Cancel and Returned put the stock back.
- **Colours:** tick them on the watch's edit page. All colours share one stock number. Under each photo choose the colour it shows; the photo then appears when a customer clicks that colour. Add more colours in `COLORS` in `lib/shared.ts`.
- **Payment:** cash on delivery only.
- **Discount on one watch:** open the watch and fill in "Sale price". Empty means no discount.
- **Sale:** on the Sale page set a percentage for all watches or one category, with a first and last day. The shop shows it at the top of every page and ends it by itself. If a watch also has its own sale price, the customer pays the lower one.
- **My orders:** customers see every order they placed on their device, with its status, on the My orders page. On another device they add it with the order number and mobile number.
- **Install as an app:** customers press "Install the app" in the phone menu or at the bottom of the page. On an iPhone it explains Share > Add to Home Screen. The button appears only where installing works, and only on the live https website or after `npm run build` and `npm start`. Without internet the app shows its own page, because prices and stock always come live from the shop.
- **Reviews:** only customers with a delivered order can write one. Hide or delete them on the Reviews page.
- **Home page:** tick "Show it large at the top of the home page" on up to 4 watches. The second photo is used there, so make it a close one.
- **Common questions and helper:** both use the answers in `lib/faq.ts`. The helper finds watches, answers these questions and checks an order. It follows fixed rules in English and Roman Urdu, costs nothing and never invents an answer.
- **Staff:** give each colleague their own login on the Staff page. For each one you choose what they may open and change: dashboard, watches, orders, customers and reviews. Only you, the owner, mark payments as received, open settings and staff, and delete anything. Removing a colleague logs them out at once.
- **Photo before sending:** after you confirm an order, open it, send the customer a WhatsApp photo of their watch and press "I sent the photo". Turn the promise off in Settings if you cannot do this for every order.
- **Settings:** delivery fee, free delivery, WhatsApp number, email, social media.

## Your data
On your computer everything is in the `data` folder. Stop the website, then copy that folder to make a backup.

## Before launch
- Change the store name in `lib/shared.ts`
- Add your own delivery times and return rules in `app/(shop)/returns/page.tsx`, and read `privacy/page.tsx`
- Replace the sample watches with your own stock and photos. The sample and banner photos are free-licence Unsplash photos (`public/photos/CREDITS.txt`); some dials show a small maker's name, so do not sell under them

## Put it online
The live website needs two accounts: Supabase (database and photos) and Netlify (the website). Netlify's free plan may be used for a shop; Vercel's free plan may not. Create the Supabase project in East US (Ohio), next to Netlify's free servers. Far apart, every page is slow.

1. Create a Supabase project and copy `.env.example` to `.env.live`. Put the *transaction pooler* connection string, the project URL and the secret key into `.env.live` (names are in `.env.example`). The file also holds the admin login of the live website. Never put these into `.env.local`, or your own computer would change the live website.
2. Stop `npm run dev`, then run `npm run db:setup -- --from-local` once. It creates the tables and copies your watches, photos and settings. Orders and reviews are not copied.
3. In Netlify choose Add new project > Import an existing project > GitHub and pick this repository. Before the first deploy, add everything from `.env.live` under Environment variables. Every push to `main` then publishes the website again (15 credits each on the free plan).
4. Place one real test order. With your own domain, also set `SITE_URL` and publish again.

After that, change watches in the live admin panel. The website on your computer is a separate copy. When `db/schema.sql` changes, run `npm run db:setup` before publishing.
