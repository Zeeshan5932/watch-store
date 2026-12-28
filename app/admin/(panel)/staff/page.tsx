import type { Metadata } from "next";
import { AddStaffForm, RemoveStaff, StaffPassword } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/shared";
import { listStaff } from "@/lib/staff";
import { toggleStaffEdit } from "../../actions";
export const metadata: Metadata = { title: "Staff" };
export default async function StaffPage() {
  await requireAdmin();
  const staff = await listStaff();
  return (
    <>
      <h1 className="text-3xl">Staff</h1>
      <p className="mt-2 max-w-prose text-navy-soft">Give each colleague their own login. They see only the watches with prices and stock. Orders, customers, reviews, settings and this page stay with you, and only you can delete a watch.</p>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_24rem]">
        <section className="min-w-0"><h2 className="text-xl">Your colleagues</h2>
          {staff.length ? <ul className="mt-3 border-t border-line">{staff.map((s) => (
            <li key={s.id} className="border-b border-line py-5">
              <p className="font-medium break-words">{s.name}</p>
              <p className="text-navy-soft break-words">{s.email}</p>
              <p className="mt-1">{s.can_edit ? "Can add and change watches" : "Can only look"}<span className="text-sm text-navy-soft">, since {formatDate(s.created_at)}</span></p>
              <div className="mt-1 -ml-2 flex flex-wrap items-start gap-x-2">
                <form action={toggleStaffEdit}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="can_edit" value={String(!s.can_edit)} /><button className="min-h-11 px-2 underline underline-offset-4">{s.can_edit ? "Only allow looking" : "Allow changes"}</button></form>
                <StaffPassword id={s.id} name={s.name} />
                <RemoveStaff id={s.id} name={s.name} />
              </div>
            </li>))}</ul> : <p className="py-4 text-navy-soft">No colleagues yet. Add the first one with the form.</p>}
        </section>
        <section><h2 className="text-xl">Add a colleague</h2><AddStaffForm key={staff.length} /></section>
      </div>
    </>
  );
}
