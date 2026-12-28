// Prepares the live Supabase database. Safe to run again.
// Reads .env.live, so `npm run dev` on your computer never touches the live website.
// Run: npm run db:setup                  (tables and photo bucket)
//      npm run db:setup -- --from-local  (also copies your watches, photos and settings. Stop `npm run dev` first)
// Copying happens only while the live website has no watches. Orders and reviews are never copied.
import { readFileSync } from "node:fs";
import pg from "pg";
try { process.loadEnvFile(".env.live"); } catch { /* variables may already be set */ }
const { DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, DATABASE_CA_CERT: ca } = process.env;
const stop = (m) => { console.error(m); process.exit(1); };
if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_SECRET_KEY) stop("Set DATABASE_URL, SUPABASE_URL and SUPABASE_SECRET_KEY in .env.live first.");
const base = SUPABASE_URL.replace(/\/$/, "") + "/storage/v1";
const auth = { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` };
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);
const db = new pg.Client({ connectionString: DATABASE_URL, ssl: isLocal ? false : ca ? { ca } : { rejectUnauthorized: false } });
await db.connect();
await db.query(readFileSync("db/schema.sql", "utf8"));
console.log("Tables ready.");

if ((await fetch(`${base}/bucket/watches`, { headers: auth })).ok) console.log("Photo bucket ready.");
else {
  const r = await fetch(`${base}/bucket`, {
    method: "POST", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ id: "watches", name: "watches", public: true, file_size_limit: 4194304, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"] }),
  });
  if (!r.ok) stop(`Could not create the photo bucket: ${await r.text()}`);
  console.log("Photo bucket created.");
}

if (process.argv.includes("--from-local")) {
  if ((await db.query("select 1 from products limit 1")).rowCount) stop("The live website already has watches. Nothing was copied.");
  const { PGlite } = await import("@electric-sql/pglite");
  const local = await PGlite.create(process.env.LOCAL_DB_DIR ?? "data/db");
  const { rows: products } = await local.query("select * from products order by created_at");
  const { rows: [settings] } = await local.query("select * from settings where id = 1");
  await local.close();
  // Uploaded photos move to Supabase, so their addresses change.
  const moved = new Map();
  for (const url of new Set(products.flatMap((p) => p.images))) {
    if (!url.startsWith("/uploads/")) continue;
    const name = url.slice(9), type = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[name.split(".").pop()];
    const r = await fetch(`${base}/object/watches/${name}`, { method: "POST", headers: { ...auth, "Content-Type": type, "x-upsert": "true" }, body: readFileSync(`data/uploads/${name}`) });
    if (!r.ok) stop(`Could not copy a photo: ${await r.text()}`);
    moved.set(url, `${base}/object/public/watches/${name}`);
  }
  const now = (u) => moved.get(u) ?? u;
  const insert = async (table, row, end = "") => {
    const cols = Object.keys(row), marks = cols.map((_, i) => `$${i + 1}`);
    await db.query(`insert into ${table} (${cols.join(",")}) values (${marks.join(",")}) ${end}`, Object.values(row));
  };
  await db.query("begin");
  for (const p of products) {
    const tags = Object.fromEntries(Object.entries(p.photo_colors).map(([u, c]) => [now(u), c]));
    await insert("products", { ...p, images: p.images.map(now), photo_colors: JSON.stringify(tags), wrist_marks: JSON.stringify(Object.fromEntries(Object.entries(p.wrist_marks ?? {}).map(([u, m]) => [now(u), m]))) });
  }
  const set = Object.keys(settings).filter((c) => c !== "id").map((c) => `${c}=excluded.${c}`).join(",");
  await insert("settings", settings, `on conflict (id) do update set ${set}`);
  await db.query("commit");
  console.log(`Copied ${products.length} watches, ${moved.size} uploaded photos and your settings.`);
}
await db.end();
