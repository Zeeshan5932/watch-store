import { cookies } from "next/headers";
import { ordersByTokens } from "./orders";

// The orders of this browser. The cookie holds only their secret keys, and scripts on the page cannot read it.
// It is set by the server, because phones delete what a page saves itself after a week without a visit.
const COOKIE = "my_orders", MAX = 20;
const tokens = async () => ((await cookies()).get(COOKIE)?.value ?? "").split(".").filter((t) => /^[\w-]{32}$/.test(t)).slice(0, MAX);

export async function rememberOrder(token: string) {
  const list = [token, ...(await tokens()).filter((t) => t !== token)].slice(0, MAX);
  (await cookies()).set(COOKIE, list.join("."), { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.HOSTED_ON), path: "/", maxAge: 400 * 86400 });
}
export const forgetOrders = async () => { (await cookies()).delete(COOKIE); };
export async function myOrders() {
  const list = await tokens();
  return list.length ? ordersByTokens(list) : [];
}
