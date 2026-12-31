import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin-forms";
import { Logo } from "@/components/logo";
import { currentUser } from "@/lib/auth";
export const metadata: Metadata = { title: "Log in" };
export default async function Login() {
  if (await currentUser()) redirect("/admin");
  return <main className="grid min-h-dvh place-items-center bg-[#0a1a33] p-5"><div className="w-full max-w-sm"><div className="mb-8 flex justify-center"><Logo /></div><div className="rounded-xl bg-page p-8"><h1 className="text-3xl">Admin log in</h1><LoginForm /></div></div></main>;
}
