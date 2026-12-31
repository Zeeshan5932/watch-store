"use client";
import { startTransition as startAction, useActionState, useEffect, useRef, useState } from "react";
import { changeStaffAccess, changeStaffPassword, createStaff, deleteNote, deleteProducts, deleteReview, deleteStaff, login, saveCustomerCard, saveProduct, saveSale, saveSettings, setPaid, setPhoto, setStatus, writeNote, type FormState } from "@/app/admin/actions";
import { SECTIONS } from "@/lib/access";
import { CATEGORIES, COLORS, MAX_IMAGES, SOCIAL, type OrderStatus, type Product, type Settings } from "@/lib/shared";

const Msg = ({ s }: { s: FormState }) => <div aria-live="polite">{s.error && <p className="notice">{s.error}</p>}{s.ok && <p className="text-ok">{s.ok}</p>}</div>;

export function LoginForm() {
  const [s, action, busy] = useActionState(login, {} as FormState);
  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block"><span className="label">Email</span><input className="field" type="email" name="email" autoComplete="username" required /></label>
      <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
      <Msg s={s} />
      <button className="btn-gold w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
    </form>
  );
}

/** Asks before something that cannot be undone. */
export function ConfirmDialog({ open, title, body, children }: { open: React.RefObject<HTMLDialogElement | null>; title: string; body: string; children: React.ReactNode }) {
  return (
    <dialog ref={open} aria-label={title} className="m-auto w-[min(26rem,calc(100%-2rem))] bg-page p-6 text-ink">
      <h2 className="text-xl">{title}</h2><p className="mt-2 text-ink-soft">{body}</p>
      <div className="mt-6 flex justify-end gap-3"><button type="button" autoFocus className="btn-line" onClick={() => open.current?.close()}>Keep</button>{children}</div>
    </dialog>
  );
}

export function DeleteBar({ total }: { total: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(0);
  const boxes = () => [...document.querySelectorAll<HTMLInputElement>('input[name="id"][form="bulk"]')];
  // The tick boxes sit in the list below, outside this form, so listen on the page.
  useEffect(() => {
    const count = () => setN(boxes().filter((b) => b.checked).length);
    count();
    document.addEventListener("change", count);
    return () => document.removeEventListener("change", count);
  }, []);
  return (
    <form id="bulk" action={deleteProducts} className="flex flex-wrap items-center gap-3">
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-gold" checked={n > 0 && n === total} onChange={(e) => { const on = e.target.checked; boxes().forEach((b) => { b.checked = on; }); setN(on ? total : 0); }} />Select all on this page</label>
      <button type="button" disabled={!n} onClick={() => dialog.current?.showModal()} className="min-h-11 border border-danger px-4 text-danger enabled:hover:bg-danger enabled:hover:text-white disabled:border-line disabled:text-ink-soft">{n ? `Delete selected (${n})` : "Delete selected"}</button>
      <ConfirmDialog open={dialog} title={`Delete ${n} watch${n === 1 ? "" : "es"}?`} body="Their photos are deleted too. This cannot be undone. Old orders keep the watch name and price.">
        <button className="btn-danger" onClick={() => setTimeout(() => dialog.current?.close())}>Delete</button>
      </ConfirmDialog>
    </form>
  );
}
export function DeleteOne({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="min-h-11 px-2 text-danger underline underline-offset-4" onClick={() => dialog.current?.showModal()} aria-label={`Delete ${name}`}>Delete</button>
      <ConfirmDialog open={dialog} title={`Delete ${name}?`} body="Its photos are deleted too. This cannot be undone. Old orders keep the watch name and price.">
        <form action={deleteProducts} onSubmit={() => dialog.current?.close()}><input type="hidden" name="id" value={id} /><button className="btn-danger">Delete</button></form>
      </ConfirmDialog>
    </>
  );
}

export function DeleteReview({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="min-h-11 px-2 text-danger underline underline-offset-4" onClick={() => dialog.current?.showModal()} aria-label={`Delete review by ${name}`}>Delete</button>
      <ConfirmDialog open={dialog} title="Delete this review?" body="This cannot be undone. To only take it off the shop, use Hide.">
        <form action={deleteReview} onSubmit={() => dialog.current?.close()}><input type="hidden" name="id" value={id} /><button className="btn-danger">Delete</button></form>
      </ConfirmDialog>
    </>
  );
}
export function PaidButton({ id }: { id: string }) {
  const [s, run, busy] = useActionState(setPaid, {} as FormState);
  return <form action={run} className="mt-4 space-y-3"><input type="hidden" name="id" value={id} /><button className="btn-gold" disabled={busy}>Payment received</button><Msg s={s} /></form>;
}
export function PhotoSent({ id, sent }: { id: string; sent: boolean }) {
  const [s, run, busy] = useActionState(setPhoto, {} as FormState);
  return <form action={run} className="space-y-3"><input type="hidden" name="id" value={id} /><input type="hidden" name="sent" value={String(!sent)} /><button className={sent ? "min-h-11 underline underline-offset-4" : "btn-gold"} disabled={busy}>{sent ? "Undo" : "I sent the photo"}</button><Msg s={s} /></form>;
}

/** Phone photos are 5 to 10 MB. Shrink them in the browser so uploads and the shop stay fast. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.86));
  if (!blob) throw new Error("no blob");
  return blob;
}

function Photos({ initial, colors, onBusy }: { initial: string[]; colors: Record<string, string>; onBusy: (b: boolean) => void }) {
  const [urls, setUrls] = useState(initial);
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);
  const add = async (files: File[]) => {
    setNote(""); setWorking(true); onBusy(true);
    let room = MAX_IMAGES - urls.length;
    for (const f of files) {
      if (room-- <= 0) { setNote(`Up to ${MAX_IMAGES} photos per watch.`); break; }
      try {
        const body = await shrink(f).catch(() => { throw new Error(`${f.name} is not a photo that can be used. Try a JPG or PNG.`); });
        const res = await fetch("/api/admin/upload", { method: "POST", body, headers: { "Content-Type": "application/octet-stream" } });
        const d = await res.json().catch(() => ({ error: "Upload failed. Please try again." }));
        if (!res.ok) throw new Error(d.error);
        setUrls((u) => [...u, d.url]);
      } catch (e) { setNote(e instanceof Error ? e.message : "Upload failed."); room++; }
    }
    setWorking(false); onBusy(false);
  };
  const first = (u: string) => setUrls([u, ...urls.filter((x) => x !== u)]);
  return (
    <fieldset onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!working) add([...e.dataTransfer.files]); }}>
      <legend className="label">Photos</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {urls.map((u, i) => (
          <div key={u} className="overflow-hidden border border-line">
            <input type="hidden" name="images" value={u} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt={`Photo ${i + 1}`} className="aspect-[4/5] w-full object-cover" />
            <label className="block p-2 text-sm"><span className="mb-1 block text-ink-soft">Colour in this photo</span>
              <select name="photo_color" defaultValue={colors[u] ?? ""} className="min-h-11 w-full border border-line bg-page px-2"><option value="">Any colour</option>{COLORS.map((c) => <option key={c.name}>{c.name}</option>)}</select></label>
            <div className="flex items-center justify-between px-2 text-sm">
              {i ? <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => first(u)}>Make main</button> : <span className="font-medium">Main photo</span>}
              <button type="button" className="min-h-11 text-danger underline underline-offset-4" onClick={() => setUrls(urls.filter((x) => x !== u))} aria-label={`Remove photo ${i + 1}`}>Remove</button>
            </div>
          </div>
        ))}
        <label className="grid min-h-40 cursor-pointer place-items-center border-2 border-dashed border-edge p-4 text-center focus-within:outline-2 focus-within:outline-gold hover:border-ink hover:bg-mist">
          <span><span className="font-medium">{working ? "Uploading…" : "Add photos"}</span><br /><span className="text-sm text-ink-soft">Choose or drop here</span></span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={working} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
      </div>
      <p className="mt-2 text-sm text-ink-soft">Tall photos (4:5) fit best. The second photo appears when a customer points at the watch. If you choose the colour of a photo, it appears when the customer clicks that colour.</p>
      {note && <p className="notice mt-3" role="alert">{note}</p>}
    </fieldset>
  );
}

export function ProductForm({ p }: { p?: Product }) {
  const [s, run, busy] = useActionState(saveProduct, {} as FormState);
  const [up, setUp] = useState(false);
  const t = (name: keyof Product, label: string, placeholder?: string) => (
    <label className="block"><span className="label">{label}</span><input className="field" name={name} defaultValue={String(p?.[name] ?? "")} placeholder={placeholder} maxLength={60} /></label>
  );
  return (
    // onSubmit instead of action: React empties the fields of an action form when the server returns an error.
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} className="grid gap-10 lg:grid-cols-2">
      <div className="space-y-5">
        <input type="hidden" name="id" value={p?.id ?? ""} /><input type="hidden" name="stock_was" value={p?.stock ?? 0} />
        <label className="block"><span className="label">Name</span><input className="field" name="name" defaultValue={p?.name} required maxLength={120} /></label>
        <div className="grid grid-cols-2 gap-4">
          <label><span className="label">Price (Rs)</span><input className="field" name="price" inputMode="numeric" defaultValue={p?.price} required /></label>
          <label><span className="label">Stock</span><input className="field" name="stock" inputMode="numeric" defaultValue={p?.stock} required /></label>
        </div>
        <label className="block"><span className="label">Sale price (Rs)</span><input className="field" name="sale_price" inputMode="numeric" defaultValue={p?.sale_price ?? ""} placeholder="Empty means no discount" /><span className="mt-1.5 block text-sm text-ink-soft">Only for this watch. The shop shows the normal price crossed out next to it.</span></label>
        <label className="block"><span className="label">Category</span><select className="field" name="category" defaultValue={p?.category ?? ""} required><option value="" disabled>Choose</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <fieldset><legend className="label">Colours</legend>
          <div className="flex flex-wrap gap-2">{COLORS.map((c) => (
            <label key={c.name} className="flex min-h-11 cursor-pointer items-center gap-2 border border-line px-3 has-checked:border-ink has-checked:bg-mist"><input type="checkbox" name="colors" value={c.name} defaultChecked={p?.colors.includes(c.name)} className="size-4 accent-gold" /><span className="size-4 rounded-full border border-black/25" style={{ background: c.hex }} />{c.name}</label>))}</div>
          <p className="mt-2 text-sm text-ink-soft">Tick the colours a customer can choose. All colours share the stock number above. Leave empty for no choice.</p>
        </fieldset>
        <label className="block"><span className="label">Description <span className="font-normal text-ink-soft">(shown for every colour, so do not name one colour)</span></span><textarea className="field min-h-36" name="description" defaultValue={p?.description} maxLength={4000} /></label>
        <div className="grid grid-cols-2 gap-4">
          {t("brand", "Brand")}{t("movement", "Movement", "Quartz")}{t("dial_size", "Case size", "40 mm")}{t("strap", "Strap", "Leather")}{t("water_resistance", "Water resistance", "5 ATM")}{t("warranty", "Warranty", "1 year")}
        </div>
      </div>
      <div className="space-y-6">
        <Photos initial={p?.images ?? []} colors={p?.photo_colors ?? {}} onBusy={setUp} />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="gift_box" defaultChecked={p?.gift_box ?? true} className="size-5 accent-gold" />Comes in a gift box</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="size-5 accent-gold" />Show this watch in the shop</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="size-5 accent-gold" />Show it large at the top of the home page</label>
        <p className="text-sm text-ink-soft">The home page shows up to 4 large watches. It uses the second photo when there is one, so make that a close one.</p>
        <Msg s={s} />
        <button className="btn-gold w-full sm:w-auto sm:px-14" disabled={busy || up}>{busy ? "Saving…" : up ? "Wait for photos…" : p ? "Save changes" : "Add watch"}</button>
      </div>
    </form>
  );
}

const ACTION: Record<OrderStatus, string> = { pending: "", confirmed: "Confirm order", shipped: "Mark shipped", delivered: "Mark delivered", cancelled: "Cancel order", returned: "Mark returned" };
export function StatusButtons({ id, next }: { id: string; next: OrderStatus[] }) {
  const [s, run, busy] = useActionState(setStatus, {} as FormState);
  const dialog = useRef<HTMLDialogElement>(null);
  const risky = next.find((n) => n === "cancelled" || n === "returned");
  const go = (status: string) => { const f = new FormData(); f.set("id", id); f.set("status", status); startAction(() => run(f)); };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {next.map((n) => <button key={n} type="button" disabled={busy} onClick={() => (n === risky ? dialog.current?.showModal() : go(n))} className={n === risky ? "btn-line text-danger" : "btn-gold"}>{ACTION[n]}</button>)}
      </div>
      <Msg s={s} />
      {risky && <ConfirmDialog open={dialog} title={`${ACTION[risky]}?`} body="The watches go back into stock. The order cannot be reopened."><button type="button" className="btn-danger" onClick={() => { dialog.current?.close(); go(risky); }}>{ACTION[risky]}</button></ConfirmDialog>}
    </div>
  );
}

export function SettingsForm({ s: v }: { s: Settings }) {
  const [s, run, busy] = useActionState(saveSettings, {} as FormState);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} className="max-w-xl space-y-5">
      <label className="block"><span className="label">Delivery fee (Rs)</span><input className="field" name="delivery_fee" inputMode="numeric" defaultValue={v.delivery_fee} required /></label>
      <label className="block"><span className="label">Free delivery on orders over (Rs)</span><input className="field" name="free_delivery_over" inputMode="numeric" defaultValue={v.free_delivery_over} required /><span className="mt-1.5 block text-sm text-ink-soft">Use 0 to always charge delivery.</span></label>
      <label className="block"><span className="label">WhatsApp number</span><input className="field" name="whatsapp" type="tel" defaultValue={v.whatsapp} placeholder="0300 1234567" /><span className="mt-1.5 block text-sm text-ink-soft">The WhatsApp buttons appear in the shop when this is filled in.</span></label>
      <label className="block"><span className="label">Contact email</span><input className="field" name="email" type="email" defaultValue={v.email} /></label>
      <div><label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="photo_promise" defaultChecked={v.photo_promise} className="size-5 accent-gold" />Promise a photo before sending</label><p className="text-sm text-ink-soft">The shop tells customers they get a WhatsApp photo of their own watch before you send it. Turn it off if you cannot do this for every order.</p></div>
      <h2 className="pt-6 text-xl">Social media</h2>
      <p className="text-ink-soft">Write your page name or paste its link. The shop shows it at the bottom of every page and on Contact. Leave it empty to hide it.</p>
      {SOCIAL.map((x) => <label key={x.id} className="block"><span className="label">{x.label}</span><input className="field" name={x.id} defaultValue={v[x.id]} placeholder={x.example} maxLength={300} autoCapitalize="none" spellCheck={false} /></label>)}
      <Msg s={s} />
      <button className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

export function SaleForm({ s: v }: { s: Settings }) {
  const [s, run, busy] = useActionState(saveSale, {} as FormState);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} className="max-w-xl space-y-5">
      <label className="block"><span className="label">Name of the sale</span><input className="field" name="sale_name" defaultValue={v.sale_name} maxLength={40} placeholder="Eid Sale" /></label>
      <label className="block"><span className="label">Discount (%)</span><input className="field" name="sale_percent" inputMode="numeric" defaultValue={v.sale_percent || ""} required placeholder="20" /><span className="mt-1.5 block text-sm text-ink-soft">Prices are rounded down to 10 rupees.</span></label>
      <label className="block"><span className="label">Which watches</span><select className="field" name="sale_category" defaultValue={v.sale_category}><option value="">All watches</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">First day</span><input className="field" type="date" name="sale_starts" defaultValue={v.sale_starts ?? ""} /><span className="mt-1.5 block text-sm text-ink-soft">Empty: starts now.</span></label>
        <label><span className="label">Last day</span><input className="field" type="date" name="sale_ends" defaultValue={v.sale_ends ?? ""} /><span className="mt-1.5 block text-sm text-ink-soft">Empty: runs until you end it.</span></label>
      </div>
      <Msg s={s} />
      <button className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Save sale"}</button>
    </form>
  );
}

export function CustomerCard({ id, label, day, about }: { id: string; label: string; day: string; about: string }) {
  const [s, run, busy] = useActionState(saveCustomerCard, {} as FormState);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} className="mt-4 space-y-4">
      <input type="hidden" name="id" value={id} />
      <label className="block"><span className="label">Label</span><select className="field" name="label" defaultValue={label}><option value="">No label</option><option value="vip">VIP</option><option value="careful">Be careful</option></select></label>
      <div className="space-y-4">
        <label className="block"><span className="label">Contact again on</span><input className="field" type="date" name="follow_up" defaultValue={day} min="2020-01-01" max="2099-12-31" /></label>
        <label className="block"><span className="label">About</span><input className="field" name="follow_up_about" defaultValue={about} maxLength={200} placeholder="Wants a silver watch" /></label>
      </div>
      <Msg s={s} />
      <button className="btn-line" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
export function NoteForm({ id }: { id: string }) {
  const [s, run, busy] = useActionState(writeNote, {} as FormState);
  return <form action={run} className="mt-4 space-y-3"><input type="hidden" name="id" value={id} /><label className="block"><span className="sr-only">New note</span><textarea className="field min-h-24" name="body" maxLength={1000} required placeholder="What did you talk about?" /></label><Msg s={s} /><button className="btn-line" disabled={busy}>{busy ? "Saving…" : "Add note"}</button></form>;
}
export function DeleteNote({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="min-h-11 px-2 text-sm text-danger underline underline-offset-4" onClick={() => dialog.current?.showModal()}>Delete</button>
      <ConfirmDialog open={dialog} title="Delete this note?" body="This cannot be undone."><form action={deleteNote} onSubmit={() => dialog.current?.close()}><input type="hidden" name="id" value={id} /><button className="btn-danger">Delete</button></form></ConfirmDialog>
    </>
  );
}

const NewPassword = () => <label className="block"><span className="label">Password</span><input className="field" name="password" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={10} maxLength={200} required /><span className="mt-1.5 block text-sm text-ink-soft">At least 10 characters. It is not shown again, so note it now.</span></label>;
function AccessPicker({ access }: { access: string[] }) {
  return (
    <fieldset><legend className="label">What they may open</legend>
      <div className="space-y-2">{SECTIONS.map((s) => (
        <label key={s.id} className="grid grid-cols-[6.5rem_1fr] items-center gap-3"><span>{s.label}</span>
          <select className="field" name={`access_${s.id}`} defaultValue={access.includes(`${s.id}_edit`) ? "edit" : access.includes(s.id) ? "look" : ""}><option value="">No access</option><option value="look">{s.look}</option>{"edit" in s && <option value="edit">{s.edit}</option>}</select>
        </label>))}</div>
      <p className="mt-2 text-sm text-ink-soft">Orders and Customers show names, phone numbers and addresses. Give them only to people you trust.</p>
    </fieldset>
  );
}
export function StaffAccess({ id, name, access }: { id: string; name: string; access: string[] }) {
  const [s, run, busy] = useActionState(changeStaffAccess, {} as FormState);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} className="min-h-11 px-2 underline underline-offset-4" onClick={() => setOpen(!open)}>Change access</button>
      {open && <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} aria-label={`Access for ${name}`} className="order-last w-full max-w-md space-y-4 px-2 py-3"><input type="hidden" name="id" value={id} /><AccessPicker access={access} /><Msg s={s} /><button className="btn-gold" disabled={busy}>{busy ? "Saving…" : "Save access"}</button></form>}
    </>
  );
}
export function AddStaffForm() {
  const [s, run, busy] = useActionState(createStaff, {} as FormState);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} className="mt-4 space-y-5">
      <label className="block"><span className="label">Name</span><input className="field" name="name" autoComplete="off" required maxLength={60} /></label>
      <label className="block"><span className="label">Email</span><input className="field" name="email" type="email" autoComplete="off" required maxLength={200} /></label>
      <NewPassword />
      <AccessPicker access={["watches", "watches_edit"]} />
      <Msg s={s} />
      <button className="btn-gold" disabled={busy}>{busy ? "Adding…" : "Add colleague"}</button>
    </form>
  );
}
export function StaffPassword({ id, name }: { id: string; name: string }) {
  const [s, run, busy] = useActionState(changeStaffPassword, {} as FormState);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} className="min-h-11 px-2 underline underline-offset-4" onClick={() => setOpen(!open)}>New password</button>
      {open && <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startAction(() => run(f)); }} aria-label={`New password for ${name}`} className="order-last w-full max-w-sm space-y-3 px-2 py-3"><input type="hidden" name="id" value={id} /><NewPassword /><Msg s={s} /><button className="btn-gold" disabled={busy}>Save password</button></form>}
    </>
  );
}
export function RemoveStaff({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="min-h-11 px-2 text-danger underline underline-offset-4" onClick={() => dialog.current?.showModal()} aria-label={`Remove ${name}`}>Remove</button>
      <ConfirmDialog open={dialog} title={`Remove ${name}?`} body="They are logged out at once and cannot log in again. The watches they added stay.">
        <form action={deleteStaff} onSubmit={() => dialog.current?.close()}><input type="hidden" name="id" value={id} /><button className="btn-danger">Remove</button></form>
      </ConfirmDialog>
    </>
  );
}
