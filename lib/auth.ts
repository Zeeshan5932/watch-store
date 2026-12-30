import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { can, homeOf, type Access, type User } from "./access";
import { isUuid } from "./shared";
import { checkStaff, staffById } from "./staff";

const COOKIE = "admin_session";
const HOURS = 12;
const OWNER = "owner";

function config() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10 || !SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error("Admin login is not set up. Set ADMIN_EMAIL, ADMIN_PASSWORD (10+ characters) and SESSION_SECRET (32+). See README.md.");
  }
  return { ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET };
}
const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
// The password (for staff its hash) is part of the key, so changing it signs out every old session.
const sign = (value: string, password: string) => createHmac("sha256", `${config().SESSION_SECRET}:${password}`).update(value).digest("base64url");
export const isOwnerEmail = (email: string) => email.trim().toLowerCase() === config().ADMIN_EMAIL.toLowerCase();

export async function signIn(email: string, password: string) {
  const c = config();
  const owner = [same(email.trim().toLowerCase(), c.ADMIN_EMAIL.toLowerCase()), same(password, c.ADMIN_PASSWORD)].every(Boolean);
  const staff = owner || isOwnerEmail(email) ? undefined : await checkStaff(email, password);
  if (!owner && !staff) return false;
  const value = `${staff ? staff.id : OWNER}.${Date.now() + HOURS * 3600_000}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value, staff ? staff.password_hash : c.ADMIN_PASSWORD)}`, {
    httpOnly: true, sameSite: "lax", secure: Boolean(process.env.HOSTED_ON), path: "/", maxAge: HOURS * 3600,
  });
  return true;
}
export const signOut = async () => { (await cookies()).delete(COOKIE); };

/** Who is logged in. Staff are read from the database each time, so a removed colleague is out at once. */
export const currentUser = cache(async (): Promise<User | null> => {
  const [who, expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!who || !expires || !mac || !(Number(expires) > Date.now())) return null;
  const value = `${who}.${expires}`;
  if (who === OWNER) return same(mac, sign(value, config().ADMIN_PASSWORD)) ? { role: "owner", name: "Owner", access: [] } : null;
  const staff = isUuid(who) ? await staffById(who) : undefined;
  return staff && same(mac, sign(value, staff.password_hash)) ? { role: "staff", name: staff.name, access: staff.access ?? [] } : null;
});

/** Owner only. Call this first in every admin page and action, unless staff may use it. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "owner") redirect(homeOf(user));
  return user;
}
/** The owner, and staff the owner gave this access. Call this first in every page and action that staff may use. */
export async function requireAccess(what: Access) {
  const user = await requireUser();
  if (!can(user, what)) redirect(homeOf(user));
  return user;
}
/** Anyone who is logged in. Only for the frame around the pages. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}
