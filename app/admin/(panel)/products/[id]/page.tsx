import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin-forms";
import { requireAccess } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, isUuid, type Product } from "@/lib/shared";
export const generateMetadata = async ({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> => ({ title: (await params).id === "new" ? "Add a watch" : "Edit watch" });
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAccess("watches_edit");
  const { id } = await params;
  const p = id !== "new" && isUuid(id) ? (await query<Product>("select * from products where id = $1", [id]))[0] : undefined;
  if (id !== "new" && !p) notFound();
  return <><Link href="/admin/products" className="mb-2 inline-flex min-h-11 items-center text-ink-soft underline-offset-4 hover:underline">← Watches</Link><h1 className="text-3xl">{p ? `Edit ${p.name}` : "Add a watch"}</h1><p className="mt-1 mb-8 text-sm text-ink-soft">{p && [p.added_by && `Added by ${p.added_by}, ${formatDate(p.created_at)}`, p.changed_at && `Last changed by ${p.changed_by}, ${formatDate(p.changed_at)}`].filter(Boolean).join(". ")}</p><ProductForm p={p} /></>;
}
