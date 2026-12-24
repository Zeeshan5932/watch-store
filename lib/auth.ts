import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin_session";
const HOURS = 12;

function config() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10 || !SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error("Admin login is not set up. Set ADMIN_EMAIL, ADMIN_PASSWORD (10+ characters) and SESSION_SECRET (32+). See README.md.");
  }
  return { ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET };
}
const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
// The password is part of the key, so changing it signs out every old session.
const sign = (v: string) => { const c = config(); return createHmac("sha256", `${c.SESSION_SECRET}:${c.ADMIN_PASSWORD}`).update(v).digest("base64url"); };

export async function signIn(email: string, password: string) {
  const c = config();
  const ok = [same(email.trim().toLowerCase(), c.ADMIN_EMAIL.toLowerCase()), same(password, c.ADMIN_PASSWORD)].every(Boolean);
  if (!ok) return false;
  const expires = String(Date.now() + HOURS * 3600_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true, sameSite: "lax", secure: Boolean(process.env.HOSTED_ON), path: "/", maxAge: HOURS * 3600,
  });
  return true;
}
export const signOut = async () => { (await cookies()).delete(COOKIE); };

export async function isAdmin() {
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && mac && same(mac, sign(expires)) && Number(expires) > Date.now());
}
/** Call this first in every admin page and every admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
