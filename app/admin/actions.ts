"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isOwnerEmail, requireAdmin, requireEditor, signIn, signOut } from "@/lib/auth";
import { query, tx } from "@/lib/db";
import { changeStatus, markPaid, markPhoto, UserError } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { COLORS, isCategory, isUuid, MAX_IMAGES, normalizePhone, type OrderStatus } from "@/lib/shared";
import { readMark } from "@/lib/wrist";
import { addStaff, removeStaff, setStaffEdit, setStaffPassword } from "@/lib/staff";
import { isOwnImage, removeUnusedImages } from "@/lib/storage";

export type FormState = { error?: string; ok?: string };
const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const whole = (f: FormData, k: string) => { const v = String(f.get(k) ?? "").replace(/[,\s]/g, ""); return /^\d{1,8}$/.test(v) ? Number(v) : NaN; };
const ids = (f: FormData) => f.getAll("id").map(String).filter(isUuid);

export async function login(_: FormState, f: FormData): Promise<FormState> {
  if (!(await allow(`login:${await clientIp()}`, 8, 15))) return { error: "Too many tries. Please wait 15 minutes." };
  if (!(await signIn(text(f, "email", 200), String(f.get("password") ?? "")))) return { error: "The email or password is wrong." };
  redirect("/admin");
}
export async function logout() { await signOut(); redirect("/admin/login"); }

export async function saveProduct(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireEditor();
  const id = String(f.get("id") ?? "");
  const name = text(f, "name", 120), category = f.get("category"), price = whole(f, "price"), stock = whole(f, "stock");
  const images = [...new Set(f.getAll("images").map(String))];
  if (name.length < 2) return { error: "Enter a name for the watch." };
  if (!isCategory(category)) return { error: "Choose a category." };
  if (!(price > 0)) return { error: "Enter a price in whole rupees, more than 0." };
  if (Number.isNaN(stock)) return { error: "Enter the stock as a whole number, 0 or more." };
  if (images.length > MAX_IMAGES || !images.every(isOwnImage)) return { error: `Use up to ${MAX_IMAGES} photos uploaded here.` };
  const picked = COLORS.map((c) => c.name).filter((c) => f.getAll("colors").includes(c));
  const tags = f.getAll("photo_color").map(String), photoColors: Record<string, string> = {};
  for (const [i, url] of f.getAll("images").map(String).entries()) if (tags[i]) photoColors[url] = tags[i];
  const spots = f.getAll("wrist_mark").map(String), marks: Record<string, unknown> = {};
  for (const [i, url] of f.getAll("images").map(String).entries()) { const m = spots[i] && readMark(spots[i]); if (m) marks[url] = m; }
  const stray = Object.values(photoColors).find((c) => !picked.includes(c));
  if (stray) return { error: `A photo shows ${stray.slice(0, 20)}, but that colour is not ticked. Tick it under Colours, or change the photo to "Any colour".` };
  const values = [name, category, text(f, "brand", 60), text(f, "movement", 60), text(f, "strap", 60), text(f, "dial_size", 40),
    text(f, "water_resistance", 40), text(f, "warranty", 60), text(f, "description", 4000), price, stock, images, f.get("active") === "on",
    picked, f.get("featured") === "on", JSON.stringify(photoColors), user.name, JSON.stringify(marks)];

  if (id) {
    if (!isUuid(id)) return { error: "Watch not found." };
    const was = whole(f, "stock_was");
    const result = await tx(async (q) => {
      const [old] = await q<{ images: string[]; stock: number; colors: string[] }>("select images, stock, colors from products where id = $1 for update", [id]);
      if (!old) return { error: "This watch was already deleted." };
      // An order may have come in while this form was open. Do not overwrite the newer stock.
      if (stock !== was && old.stock !== was) return { error: `Stock changed to ${old.stock} while you were editing. Reload the page, then set the stock again.` };
      values[10] = stock === was ? old.stock : stock;
      // The first colour is chosen for the customer, so keep the order the watch already had.
      values[13] = [...old.colors.filter((c) => picked.includes(c)), ...picked.filter((c) => !old.colors.includes(c))];
      await q(`update products set name=$2, category=$3, brand=$4, movement=$5, strap=$6, dial_size=$7, water_resistance=$8,
        warranty=$9, description=$10, price=$11, stock=$12, images=$13, active=$14, colors=$15, featured=$16, photo_colors=$17::jsonb, changed_by=$18, changed_at=now(), wrist_marks=$19::jsonb where id=$1`, [id, ...values]);
      return { old: old.images };
    });
    if ("error" in result) return { error: result.error };
    await removeUnusedImages(result.old!.filter((u) => !images.includes(u)));
  } else {
    const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "watch";
    await tx(async (q) => {
      await q("select pg_advisory_xact_lock(hashtext('slug'))");
      const taken = new Set((await q<{ slug: string }>("select slug from products where slug = $1 or slug like $1 || '-%'", [base])).map((r) => r.slug));
      let slug = base;
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
      await q(`insert into products (slug,name,category,brand,movement,strap,dial_size,water_resistance,warranty,description,price,stock,images,active,colors,featured,photo_colors,added_by,wrist_marks)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19::jsonb)`, [slug, ...values]);
    });
  }
  redirect(`/admin/products?done=${id ? "saved" : "added"}`);
}

export async function deleteProducts(f: FormData) {
  await requireAdmin();
  const gone = await query<{ images: string[] }>("delete from products where id = any($1::uuid[]) returning images", [ids(f)]);
  await removeUnusedImages(gone.flatMap((g) => g.images));
  redirect(`/admin/products?done=deleted&n=${gone.length}`);
}
export async function toggleActive(f: FormData) {
  const user = await requireEditor();
  await query("update products set active = $2, changed_by = $3, changed_at = now() where id = any($1::uuid[])", [ids(f), f.get("active") === "true", user.name]);
  revalidatePath("/admin/products");
}

export async function setStatus(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(f.get("id"));
  try {
    await changeStatus(id, String(f.get("status")) as OrderStatus);
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
  revalidatePath(`/admin/orders/${id}`);
  return {};
}

export async function setPaid(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(f.get("id"));
  try { await markPaid(id); } catch (e) { if (e instanceof UserError) return { error: e.message }; throw e; }
  revalidatePath(`/admin/orders/${id}`);
  return {};
}
export async function setPhoto(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(f.get("id"));
  try { await markPhoto(id, f.get("sent") === "true"); } catch (e) { if (e instanceof UserError) return { error: e.message }; throw e; }
  revalidatePath(`/admin/orders/${id}`);
  return {};
}
export async function toggleReview(f: FormData) {
  await requireAdmin();
  await query("update reviews set visible = $2 where id = any($1::uuid[])", [ids(f), f.get("visible") === "true"]);
  revalidatePath("/admin/reviews");
}
export async function deleteReview(f: FormData) {
  await requireAdmin();
  await query("delete from reviews where id = any($1::uuid[])", [ids(f)]);
  revalidatePath("/admin/reviews");
}

export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const fee = whole(f, "delivery_fee"), free = whole(f, "free_delivery_over"), w = text(f, "whatsapp", 20), email = text(f, "email", 120);
  if (Number.isNaN(fee) || Number.isNaN(free)) return { error: "Enter whole rupees. Use 0 for none." };
  const whatsapp = w ? normalizePhone(w) : "";
  if (whatsapp === null) return { error: "Enter a Pakistani mobile number, like 0300 1234567." };
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a full email address, or leave it empty." };
  const easy = text(f, "easypaisa_number", 20), jazz = text(f, "jazzcash_number", 20);
  const easypaisa = easy ? normalizePhone(easy) : "", jazzcash = jazz ? normalizePhone(jazz) : "";
  if (easypaisa === null || jazzcash === null) return { error: "Enter the wallet account as a mobile number, like 0300 1234567." };
  await query(`update settings set delivery_fee=$1, free_delivery_over=$2, whatsapp=$3, email=$4,
    easypaisa_name=$5, easypaisa_number=$6, jazzcash_name=$7, jazzcash_number=$8, photo_promise=$9 where id=1`,
    [fee, free, whatsapp, email, text(f, "easypaisa_name", 80), easypaisa, text(f, "jazzcash_name", 80), jazzcash, f.get("photo_promise") === "on"]);
  revalidatePath("/admin/settings");
  return { ok: "Saved. The shop shows it now." };
}

export async function createStaff(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(f, "name", 60), email = text(f, "email", 200).toLowerCase(), password = String(f.get("password") ?? "");
  if (name.length < 2) return { error: "Enter your colleague's name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a full email address." };
  if (password.length < 10 || password.length > 200) return { error: "Use a password of at least 10 characters." };
  if (isOwnerEmail(email)) return { error: "This is your own login. Use another email for your colleague." };
  if (!(await addStaff({ name, email, password, canEdit: f.get("can_edit") === "on" }))) return { error: "A colleague with this email already exists." };
  revalidatePath("/admin/staff");
  return { ok: `${name} can log in now.` };
}
export async function changeStaffPassword(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const [id] = ids(f), password = String(f.get("password") ?? "");
  if (!id) return { error: "Colleague not found." };
  if (password.length < 10 || password.length > 200) return { error: "Use a password of at least 10 characters." };
  await setStaffPassword(id, password);
  return { ok: "Password changed. The old one no longer works." };
}
export async function toggleStaffEdit(f: FormData) {
  await requireAdmin();
  for (const id of ids(f)) await setStaffEdit(id, f.get("can_edit") === "true");
  revalidatePath("/admin/staff");
}
export async function deleteStaff(f: FormData) {
  await requireAdmin();
  for (const id of ids(f)) await removeStaff(id);
  revalidatePath("/admin/staff");
}
