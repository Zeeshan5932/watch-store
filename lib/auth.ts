import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isUuid } from "./shared";
import { checkStaff, staffById } from "./staff";

const COOKIE = "admin_session";
const HOURS = 12;
const OWNER = "owner";
/** The owner sees everything. Staff see only watches, and change them only when canEdit is true. */
export type User = { role: "owner" | "staff"; name: string; canEdit: boolean };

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
  if (who === OWNER) return same(mac, sign(value, config().ADMIN_PASSWORD)) ? { role: "owner", name: "Owner", canEdit: true } : null;
  const staff = isUuid(who) ? await staffById(who) : undefined;
  return staff && same(mac, sign(value, staff.password_hash)) ? { role: "staff", name: staff.name, canEdit: staff.can_edit } : null;
});

/** Owner only. Call this first in every admin page and action, unless staff may use it. */
export async function requireAdmin() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "owner") redirect("/admin/products");
  return user;
}
/** Owner and staff: for looking at watches. */
export async function requireStaff() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}
/** Owner and staff who may add and change watches. */
export async function requireEditor() {
  const user = await requireStaff();
  if (!user.canEdit) redirect("/admin/products");
  return user;
}
