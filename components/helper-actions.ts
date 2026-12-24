"use server";
import { answer, isUrdu, type Reply } from "@/lib/helper";
import { allow, clientIp } from "@/lib/rate-limit";

export async function askHelper(message: string, orderNo?: string, urdu?: boolean): Promise<Reply & { urdu?: boolean }> {
  try {
    if (!(await allow(`helper:${await clientIp()}`, 60, 15))) return { text: "Too many questions at once. Please wait 15 minutes." };
    // Looking up an order counts together with the Track order page, so numbers cannot be guessed here.
    if (/\d{7}/.test(String(message)) && !(await allow(`track:${await clientIp()}`, 20, 15))) return { text: "Too many tries. Please wait 15 minutes." };
    const ur = urdu === true || isUrdu(String(message ?? ""));
    return { urdu: ur, ...(await answer(String(message ?? ""), { orderNo: orderNo ? String(orderNo).slice(0, 12) : undefined, urdu: ur })) };
  } catch (e) {
    console.error("Helper failed", e);
    return { text: "I could not answer just now. Please try again.", links: [{ href: "/faq", label: "Common questions" }] };
  }
}
