import { money, percentOff } from "@/lib/shared";

type P = { price: number; was?: number | null };
/** The price now. When it is lower than normal, the normal price stands crossed out next to it. */
export function Price({ p, n = 1 }: { p: P; /** How many. */ n?: number }) {
  if (!percentOff(p)) return <span className="whitespace-nowrap tabular-nums">{money(p.price * n)}</span>;
  return <span className="tabular-nums"><span className="sr-only">Now </span><span className="whitespace-nowrap">{money(p.price * n)}</span> <span className="sr-only">, before </span><s className="ml-1 text-[.85em] whitespace-nowrap opacity-70">{money(p.was! * n)}</s></span>;
}
export const Off = ({ p, className = "" }: { p: P; className?: string }) => (percentOff(p) ? <span className={`rounded-md bg-gold-light px-2.5 py-1 text-sm font-semibold text-night ${className}`}>{percentOff(p)}% off</span> : null);
