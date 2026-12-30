import Link from "next/link";
import { can, SECTIONS } from "@/lib/access";
import { AdminNav } from "@/components/admin-nav";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logout } from "../actions";
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const links: [string, string][] = SECTIONS.filter((s) => can(user, s.id)).map((s) => [s.href, s.label]);
  if (user.role === "owner") links.push(["/admin/sale", "Sale"], ["/admin/staff", "Staff"], ["/admin/settings", "Settings"]);
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <header className="bg-band text-white">
        <div className="flex flex-wrap items-center gap-x-5 px-5 py-1.5 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:overflow-x-hidden lg:px-4 lg:py-5">
          <Link href="/admin" className="py-3 lg:mb-4 lg:px-3 lg:[&_img:first-child]:h-8! lg:[&_img:last-child]:h-3.5!"><Logo /></Link>
          <nav aria-label="Admin" className="order-last flex w-full flex-wrap gap-x-6 pb-1 lg:order-none lg:flex-col lg:gap-1 lg:pb-0"><AdminNav links={links} /></nav>
          <div className="ml-auto flex items-center gap-5 lg:mt-auto lg:ml-0 lg:flex-col lg:items-start lg:gap-0 lg:px-3 lg:pt-6">
            {user.role === "staff" && <span className="hidden max-w-40 truncate text-white/80 sm:block">{user.name}</span>}
            <Link href="/" className="py-3 text-white/80 hover:text-white">View shop</Link>
            <form action={logout}><button className="min-h-11 text-white/80 hover:text-white">Log out</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl min-w-0 px-5 py-8 pb-20 sm:py-10 lg:px-10">{children}</main>
    </div>
  );
}
