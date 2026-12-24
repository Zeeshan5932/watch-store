// Watch photos: Supabase Storage when it is set up, otherwise the ./data/uploads folder.
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { query } from "./db";

const BUCKET = "watches";
const DIR = path.join(process.cwd(), "data", "uploads");
const NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
export const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

const cloud = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, ""), key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) return { url, headers: { apikey: key, Authorization: `Bearer ${key}` }, prefix: `${url}/storage/v1/object/public/${BUCKET}/` };
  if (process.env.HOSTED_ON) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are missing.");
  return null;
};

/** Looks at the file's first bytes; the file name and type sent by a browser can lie. */
export function imageType(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

export async function saveImage(bytes: Buffer, type: string) {
  const name = `${randomUUID()}.${type}`, c = cloud();
  if (!c) {
    await mkdir(DIR, { recursive: true });
    await writeFile(path.join(DIR, name), bytes);
    return `/uploads/${name}`;
  }
  const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}/${name}`, {
    method: "POST", headers: { ...c.headers, "Content-Type": TYPES[type], "Cache-Control": "max-age=31536000" }, body: new Uint8Array(bytes),
  });
  if (!res.ok) throw new Error(`Supabase upload failed: ${res.status} ${await res.text()}`);
  return c.prefix + name;
}

export const readLocalImage = async (name: string) =>
  NAME.test(name) ? readFile(path.join(DIR, name)).catch(() => null) : null;

/** Only pictures that this website stored may be used on a product. */
export function isOwnImage(url: string) {
  if (/^\/samples\/[a-z0-9-]+\.webp$/.test(url)) return true;
  if (url.startsWith("/uploads/")) return NAME.test(url.slice(9));
  const c = cloud();
  return Boolean(c && url.startsWith(c.prefix) && NAME.test(url.slice(c.prefix.length)));
}

/** Deletes uploaded files that no product uses any more. Sample pictures are kept. */
export async function removeUnusedImages(urls: string[]) {
  for (const url of urls) {
    const name = url.split("/").pop() ?? "";
    if (url.startsWith("/samples/") || !NAME.test(name)) continue;
    const [{ used }] = await query<{ used: boolean }>("select exists(select 1 from products where $1 = any(images)) as used", [url]);
    if (used) continue;
    try {
      const c = cloud();
      if (url.startsWith("/uploads/")) await unlink(path.join(DIR, name));
      else if (c) await fetch(`${c.url}/storage/v1/object/${BUCKET}/${name}`, { method: "DELETE", headers: c.headers });
    } catch (e) {
      console.error("Could not delete image", url, e); // the product change itself already succeeded
    }
  }
}
