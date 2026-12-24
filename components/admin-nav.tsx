"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function AdminNav() {
  const path = usePathname();
  return [["/admin", "Dashboard"], ["/admin/products", "Watches"], ["/admin/orders", "Orders"], ["/admin/reviews", "Reviews"], ["/admin/settings", "Settings"]].map(([h, t]) => (
    <Link key={h} href={h} aria-current={(h === "/admin" ? path === h : path.startsWith(h)) ? "page" : undefined} className="py-3 whitespace-nowrap decoration-gold decoration-2 underline-offset-8 hover:underline aria-[current]:underline">{t}</Link>
  ));
}
