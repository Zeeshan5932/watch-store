// One small query layer with two databases behind it:
//  - DATABASE_URL set   -> your Supabase Postgres
//  - DATABASE_URL empty -> a local Postgres stored in ./data/db (nothing to install)
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;
type Db = { query: Query; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T> };

const store = globalThis as unknown as { __watchDb?: Promise<Db> };

async function openSupabase(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const ca = process.env.DATABASE_CA_CERT;
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const pool = new Pool({
    connectionString: url,
    max: 5,
    ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false },
  });
  return {
    query: async (text, params) => (await pool.query(text, params)).rows,
    tx: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn(async (text, params) => (await client.query(text, params)).rows);
        await client.query("commit");
        return result;
      } catch (e) {
        await client.query("rollback").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function openLocal(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.LOCAL_DB_DIR ?? path.join(process.cwd(), "data", "db");
  if (!dir.startsWith("memory://")) await mkdir(path.dirname(dir), { recursive: true });
  const pg = await PGlite.create(dir);
  const query: Query = async <T,>(text: string, params?: unknown[]) => (await pg.query<T>(text, params)).rows;

  const [{ found }] = await query<{ found: boolean }>("select to_regclass('public.products') is not null as found");
  await pg.exec(await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  if (!found) {
    // First start only, so deleted sample watches never come back.
    const samples = JSON.parse(await readFile(path.join(process.cwd(), "db", "samples.json"), "utf8"));
    await pg.transaction((t) => insertSamples(async (text, params) => (await t.query(text, params)).rows as never, samples));
  }
  return {
    query,
    tx: (fn) => pg.transaction((t) => fn(async <T,>(text: string, params?: unknown[]) => (await t.query<T>(text, params)).rows)),
  };
}

async function insertSamples(q: Query, samples: Record<string, string | number | boolean | string[]>[]) {
  for (const [i, p] of samples.entries()) {
    await q(
      `insert into products (slug,name,category,brand,movement,strap,dial_size,water_resistance,warranty,description,price,stock,images,colors,created_at,photo_colors,gift_box)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now() - $15::int * interval '1 minute', $16::jsonb, $17)`,
      [p.slug, p.name, p.category, p.brand, p.movement, p.strap, p.dial_size, p.water_resistance, p.warranty, p.description,
        p.price, p.stock, p.images, p.colors, i, JSON.stringify(p.photo_colors), p.gift_box ?? false],
    );
  }
}

function db() {
  if (!store.__watchDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.HOSTED_ON) throw new Error("DATABASE_URL is missing. Add it to the environment variables of your hosting.");
    const opening = url ? openSupabase(url) : openLocal();
    store.__watchDb = opening;
    opening.catch(() => { store.__watchDb = undefined; });
  }
  return store.__watchDb;
}

export const query: Query = async (text, params) => (await db()).query(text, params);
export const tx = async <T,>(fn: (q: Query) => Promise<T>): Promise<T> => (await db()).tx(fn);
