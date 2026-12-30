import type { Metadata } from "next";
import { AddStaffForm, RemoveStaff, StaffAccess, StaffPassword } from "@/components/admin-forms";
import { accessText } from "@/lib/access";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/shared";
import { listStaff } from "@/lib/staff";
export const metadata: Metadata = { title: "Staff" };
export default async function StaffPage() {
  await requireAdmin();
  const staff = await listStaff();
  return (
    <>
      <h1 className="text-3xl">Staff</h1>
      <p className="mt-2 max-w-prose text-ink-soft">Give each colleague their own login. You choose what each one may open and change. Marking a payment as received, settings, this page and deleting anything always stay with you.</p>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_24rem]">
        <section className="min-w-0"><h2 className="text-xl">Your colleagues</h2>
          {staff.length ? <ul className="mt-3 border-t border-line">{staff.map((s) => (
            <li key={s.id} className="border-b border-line py-5">
              <p className="font-medium break-words">{s.name}</p>
              <p className="text-ink-soft break-words">{s.email}</p>
              <p className="mt-1">{accessText(s.access ?? [])}</p><p className="text-sm text-ink-soft">Added {formatDate(s.created_at)}</p>
              <div className="mt-1 -ml-2 flex flex-wrap items-start gap-x-2">
                <StaffAccess id={s.id} name={s.name} access={s.access ?? []} />
                <StaffPassword id={s.id} name={s.name} />
                <RemoveStaff id={s.id} name={s.name} />
              </div>
            </li>))}</ul> : <p className="py-4 text-ink-soft">No colleagues yet. Add the first one with the form.</p>}
        </section>
        <section><h2 className="text-xl">Add a colleague</h2><AddStaffForm key={staff.length} /></section>
      </div>
    </>
  );
}
