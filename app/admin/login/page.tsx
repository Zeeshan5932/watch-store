import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin-forms";
import { currentUser } from "@/lib/auth";
import { STORE_NAME } from "@/lib/shared";
export const metadata: Metadata = { title: "Log in" };
export default async function Login() {
  if (await currentUser()) redirect("/admin");
  return <main className="grid min-h-dvh place-items-center bg-navy-deep p-5"><div className="w-full max-w-sm bg-white p-8"><p className="font-display tracking-[.14em] uppercase">{STORE_NAME}</p><h1 className="mt-6 text-3xl">Admin log in</h1><LoginForm /></div></main>;
}
