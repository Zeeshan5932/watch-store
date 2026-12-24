// Replaces the first, drawn sample watches in your local database with the photographed ones.
// Watches you added yourself, orders and settings are not touched.
// Stop `npm run dev` first, then run: npm run samples:replace
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
if (await fetch("http://localhost:3000/robots.txt", { signal: AbortSignal.timeout(3000) }).then(() => true, (e) => e.name === "TimeoutError")) {
  console.error("The website is still running. Stop it with Ctrl+C, then run this again."); process.exit(1);
}
const OLD = ["summit-gmt", "field-36-olive", "noor-28-rose", "chandni-pearl", "pulse-s2", "pulse-mini-sand", "circuit-chrono", "harbour-diver-200", "meridian-38-navy", "midnight-auto", "qasr-roman-40", "zeenat-emerald"];
const db = await PGlite.create(process.env.LOCAL_DB_DIR ?? "data/db");
await db.exec(readFileSync("db/schema.sql", "utf8"));
await db.transaction(async (t) => {
  // Only rows that still show nothing but their drawn pictures.
  const gone = await t.query("delete from products where images <> '{}' and images <@ $1::text[] returning name", [OLD.flatMap((s) => [`/samples/${s}-1.webp`, `/samples/${s}-2.webp`])]);
  console.log(`Removed ${gone.rows.length} old samples: ${gone.rows.map((r) => r.name).join(", ") || "none"}`);
  let added = 0;
  if (gone.rows.length) for (const [i, p] of JSON.parse(readFileSync("db/samples.json", "utf8")).entries()) {
    const r = await t.query(`insert into products (slug,name,category,brand,movement,strap,dial_size,water_resistance,warranty,description,price,stock,images,colors,created_at,photo_colors)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now() - $15::int * interval '1 minute', $16::jsonb) on conflict (slug) do nothing returning id`,
      [p.slug, p.name, p.category, p.brand, p.movement, p.strap, p.dial_size, p.water_resistance, p.warranty, p.description, p.price, p.stock, p.images, p.colors, i, JSON.stringify(p.photo_colors)]);
    added += r.rows.length;
  }
  console.log(`Added ${added} new samples.`);
});
await db.close();
