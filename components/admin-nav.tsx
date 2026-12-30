"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function AdminNav({ links }: { links: [string, string][] }) {
  const path = usePathname();
  return links.map(([h, t]) => (
    <Link key={h} href={h} aria-current={(h === "/admin" ? path === h : path.startsWith(h)) ? "page" : undefined} className="py-2.5 whitespace-nowrap lg:rounded lg:px-3 lg:py-2.5 lg:no-underline! lg:hover:bg-white/10 lg:aria-[current]:bg-white/10 lg:aria-[current]:text-gold-light decoration-gold decoration-2 underline-offset-8 hover:underline aria-[current]:underline">{t}</Link>
  ));
}
