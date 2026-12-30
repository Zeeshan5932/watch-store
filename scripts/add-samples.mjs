// Adds the sample watches from db/samples.json to your local database.
// It only adds: a watch that already exists is kept as it is. A sample whose photos you did not change gets the photos for its colours.
// Stop `npm run dev` first, then run: npm run samples
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
if (!process.env.LOCAL_DB_DIR && await fetch("http://localhost:3000/robots.txt", { signal: AbortSignal.timeout(3000) }).then(() => true, (e) => e.name === "TimeoutError")) {
  console.error("The website is still running. Stop it with Ctrl+C, then run this again."); process.exit(1);
}
const db = await PGlite.create(process.env.LOCAL_DB_DIR ?? "data/db");
await db.exec(readFileSync("db/schema.sql", "utf8"));
let added = 0;
await db.transaction(async (t) => {
  for (const [i, p] of JSON.parse(readFileSync("db/samples.json", "utf8")).entries()) {
    const r = await t.query(`insert into products (slug,name,category,brand,movement,strap,dial_size,water_resistance,warranty,description,price,stock,images,colors,created_at,photo_colors,gift_box)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now() - $15::int * interval '1 second', $16::jsonb, $17) on conflict (slug) do nothing returning id`,
      [p.slug, p.name, p.category, p.brand, p.movement, p.strap, p.dial_size, p.water_resistance, p.warranty, p.description, p.price, p.stock, p.images, p.colors, i, JSON.stringify(p.photo_colors), p.gift_box ?? false]);
    added += r.rows.length;
    // A sample that still shows only its first photos also gets the photos of its other colours.
    await t.query(`update products set images = $3, photo_colors = $4::jsonb, colors = case when colors = '{}' then $2::text[] else colors end
      where slug = $1 and photo_colors = '{}' and cardinality(images) > 0 and images <@ $3::text[]`, [p.slug, p.colors, p.images, JSON.stringify(p.photo_colors)]);
  }
});
await db.close();
console.log(`Added ${added} sample watches.`);
