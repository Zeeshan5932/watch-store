import Link from "next/link";
export default function NotFound() {
  return <main className="wrap grid min-h-dvh content-center justify-items-start gap-5"><h1 className="text-4xl">This page does not exist</h1><p className="text-navy-soft">The watch may have been removed, or the link is wrong.</p><Link href="/products" className="btn-navy">See all watches</Link></main>;
}
