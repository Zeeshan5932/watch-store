// Colleagues' logins. Passwords are stored only as scrypt hashes.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { query } from "./db.ts";

export type Staff = { id: string; name: string; email: string; access: string[] | null; created_at: string };
type Row = Staff & { password_hash: string };

const derive = (password: string, salt: string) => new Promise<Buffer>((done, fail) =>
  scrypt(password.normalize("NFKC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, key) => (e ? fail(e) : done(key))));
async function hash(password: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${(await derive(password, salt)).toString("base64url")}`;
}
async function matches(password: string, stored: string) {
  const [salt, key] = stored.split(".");
  return timingSafeEqual(await derive(password, salt), Buffer.from(key, "base64url"));
}
const NOBODY = `none.${Buffer.alloc(32).toString("base64url")}`;

/** The colleague with this email and password. An unknown email takes as long as a wrong password. */
export async function checkStaff(email: string, password: string) {
  const [row] = await query<Row>("select * from staff where email = $1", [email.trim().toLowerCase()]);
  const ok = await matches(password, row?.password_hash ?? NOBODY);
  return row && ok ? row : undefined;
}
export const staffById = async (id: string) => (await query<Row>("select * from staff where id = $1", [id]))[0];
export const listStaff = () => query<Staff>("select id, name, email, access, created_at from staff order by created_at");
/** Returns false when the email is already used. */
export async function addStaff(s: { name: string; email: string; password: string; access: string[] }) {
  const rows = await query("insert into staff (name, email, password_hash, access) values ($1,$2,$3,$4) on conflict (email) do nothing returning id",
    [s.name, s.email.toLowerCase(), await hash(s.password), s.access]);
  return rows.length > 0;
}
/** Signs the colleague out everywhere, because the hash is part of the session key. */
export const setStaffPassword = async (id: string, password: string) => { await query("update staff set password_hash = $2 where id = $1", [id, await hash(password)]); };
/** Works at once, because the access is read again on every page. */
export const setStaffAccess = async (id: string, access: string[]) => { await query("update staff set access = $2 where id = $1", [id, access]); };
export const removeStaff = async (id: string) => { await query("delete from staff where id = $1", [id]); };
