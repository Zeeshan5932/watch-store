import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { STORE_NAME } from "@/lib/shared";
import { logout } from "../actions";
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="bg-navy text-white">
        <div className="wrap flex flex-wrap items-center gap-x-5 md:gap-x-7 py-1.5">
          <Link href="/admin" className="py-3 text-lg font-semibold whitespace-nowrap md:mr-4">{STORE_NAME}</Link>
          <nav aria-label="Admin" className="no-bar order-last flex w-full justify-between gap-2.5 overflow-x-auto text-sm sm:text-base md:order-none md:w-auto md:justify-start md:gap-7"><AdminNav /></nav>
          <Link href="/" className="ml-auto py-3 text-white/80 hover:text-white">View shop</Link>
          <form action={logout} ><button className="min-h-11 text-white/80 hover:text-white">Log out</button></form>
        </div>
      </header>
      <main className="wrap py-8 pb-20 sm:py-10">{children}</main>
    </>
  );
}
