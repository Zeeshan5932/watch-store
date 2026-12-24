// Asks for the two Supabase secrets, checks them, and saves them in .env.live. What you paste stays hidden.
// Run: npm run live:keys
import { readFileSync, writeFileSync } from "node:fs";
import readline from "node:readline";
import { Writable } from "node:stream";
import pg from "pg";
const FILE = ".env.live";
const rl = readline.createInterface({ input: process.stdin, output: new Writable({ write: (_, __, done) => done() }), terminal: true });
rl.on("SIGINT", () => { console.log("\nStopped. Nothing was saved."); process.exit(1); });
const ask = (text) => new Promise((done) => { process.stdout.write(text); rl.question("", (a) => { console.log(a.trim() ? ` (${a.trim().length} characters received)` : " (nothing received)"); done(a.trim()); }); });
const save = (name, value) => writeFileSync(FILE, readFileSync(FILE, "utf8").replace(new RegExp(`^${name}=.*$`, "m"), () => `${name}=${value}`));
const read = (name) => readFileSync(FILE, "utf8").match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim() ?? "";

for (;;) {
  const password = await ask("\n1) Paste the DATABASE PASSWORD, then press Enter: ");
  if (!password) continue;
  const url = read("DATABASE_URL").replace(/^(postgres(?:ql)?:\/\/[^:]+:).*(@[^@]+)$/, (_, a, b) => a + encodeURIComponent(password) + b);
  const db = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
  try { await db.connect(); await db.end(); save("DATABASE_URL", url); console.log("   Password is correct. Saved."); break; }
  catch (e) { console.log(e.code === "28P01" ? "   This password is not correct. Try again." : `   Could not connect (${e.code ?? e.message}). Try again.`); }
}
for (;;) {
  const key = await ask("\n2) Paste the SECRET KEY (starts with sb_secret_), then press Enter: ");
  if (!key.startsWith("sb_secret_")) { console.log("   This is not the secret key. It must start with sb_secret_"); continue; }
  const r = await fetch(`${read("SUPABASE_URL").replace(/\/$/, "")}/storage/v1/bucket`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }).catch(() => null);
  if (r?.ok) { save("SUPABASE_SECRET_KEY", key); console.log("   Key is correct. Saved."); break; }
  console.log(`   Supabase did not accept this key (${r?.status ?? "no connection"}). Try again.`);
}
console.log("\nDONE. Both are saved. You can go back to the chat.");
rl.close();
