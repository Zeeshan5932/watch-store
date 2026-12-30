import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { requireStaff } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logout } from "../actions";
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <>
      <header className="bg-band text-white">
        <div className="wrap flex flex-wrap items-center gap-x-5 md:gap-x-7 py-1.5">
          <Link href="/admin" className="py-3 md:mr-4"><Logo /></Link>
          <nav aria-label="Admin" className="no-bar order-last flex w-full justify-between gap-2.5 overflow-x-auto text-sm sm:text-base md:order-none md:w-auto md:justify-start md:gap-7"><AdminNav owner={user.role === "owner"} /></nav>
          {user.role === "staff" && <span className="ml-auto hidden max-w-40 truncate text-white/80 sm:block">{user.name}</span>}
          <Link href="/" className={`ml-auto py-3 text-white/80 hover:text-white ${user.role === "staff" ? "sm:ml-0" : ""}`}>View shop</Link>
          <form action={logout} ><button className="min-h-11 text-white/80 hover:text-white">Log out</button></form>
        </div>
      </header>
      <main className="wrap py-8 pb-20 sm:py-10">{children}</main>
    </>
  );
}
