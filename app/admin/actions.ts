"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { readAccess } from "@/lib/access";
import { isOwnerEmail, requireAccess, requireAdmin, signIn, signOut } from "@/lib/auth";
import { query, tx } from "@/lib/db";
import { addNote, customerById, followUpDone, LABELS, removeNote, saveCustomer, type Customer } from "@/lib/customers";
import { changeStatus, markPaid, markPhoto, UserError } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { COLORS, isCategory, isUuid, MAX_IMAGES, normalizePhone, SOCIAL, socialLink, type OrderStatus } from "@/lib/shared";
import { addStaff, removeStaff, setStaffAccess, setStaffPassword } from "@/lib/staff";
import { isOwnImage, removeUnusedImages } from "@/lib/storage";

export type FormState = { error?: string; ok?: string };
const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const whole = (f: FormData, k: string) => { const v = String(f.get(k) ?? "").replace(/[,\s]/g, ""); return /^\d{1,8}$/.test(v) ? Number(v) : NaN; };
const accessOf = (f: FormData) => readAccess((s) => f.get(`access_${s}`));
const ids = (f: FormData) => f.getAll("id").map(String).filter(isUuid);

const isDay = (d: string) => /^20\d{2}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toJSON()?.slice(0, 10) === d;

export async function login(_: FormState, f: FormData): Promise<FormState> {
  if (!(await allow(`login:${await clientIp()}`, 8, 15))) return { error: "Too many tries. Please wait 15 minutes." };
  if (!(await signIn(text(f, "email", 200), String(f.get("password") ?? "")))) return { error: "The email or password is wrong." };
  redirect("/admin");
}
export async function logout() { await signOut(); redirect("/admin/login"); }

export async function saveProduct(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireAccess("watches_edit");
  const id = String(f.get("id") ?? "");
  const name = text(f, "name", 120), category = f.get("category"), price = whole(f, "price"), stock = whole(f, "stock");
  const images = [...new Set(f.getAll("images").map(String))];
  if (name.length < 2) return { error: "Enter a name for the watch." };
  if (!isCategory(category)) return { error: "Choose a category." };
  if (!(price > 0)) return { error: "Enter a price in whole rupees, more than 0." };
  const salePrice = text(f, "sale_price", 12) ? whole(f, "sale_price") : null;
  if (salePrice !== null && !(salePrice > 0 && salePrice < price)) return { error: "The sale price must be a whole number below the normal price. Leave it empty for no sale price." };
  if (Number.isNaN(stock)) return { error: "Enter the stock as a whole number, 0 or more." };
  if (images.length > MAX_IMAGES || !images.every(isOwnImage)) return { error: `Use up to ${MAX_IMAGES} photos uploaded here.` };
  const picked = COLORS.map((c) => c.name).filter((c) => f.getAll("colors").includes(c));
  const tags = f.getAll("photo_color").map(String), photoColors: Record<string, string> = {};
  for (const [i, url] of f.getAll("images").map(String).entries()) if (tags[i]) photoColors[url] = tags[i];
  const stray = Object.values(photoColors).find((c) => !picked.includes(c));
  if (stray) return { error: `A photo shows ${stray.slice(0, 20)}, but that colour is not ticked. Tick it under Colours, or change the photo to "Any colour".` };
  const values = [name, category, text(f, "brand", 60), text(f, "movement", 60), text(f, "strap", 60), text(f, "dial_size", 40),
    text(f, "water_resistance", 40), text(f, "warranty", 60), text(f, "description", 4000), price, stock, images, f.get("active") === "on",
    picked, f.get("featured") === "on", JSON.stringify(photoColors), user.name, f.get("gift_box") === "on", salePrice];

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
        warranty=$9, description=$10, price=$11, stock=$12, images=$13, active=$14, colors=$15, featured=$16, photo_colors=$17::jsonb, changed_by=$18, changed_at=now(), gift_box=$19, sale_price=$20 where id=$1`, [id, ...values]);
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
      await q(`insert into products (slug,name,category,brand,movement,strap,dial_size,water_resistance,warranty,description,price,stock,images,active,colors,featured,photo_colors,added_by,gift_box,sale_price)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19,$20)`, [slug, ...values]);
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
  const user = await requireAccess("watches_edit");
  await query("update products set active = $2, changed_by = $3, changed_at = now() where id = any($1::uuid[])", [ids(f), f.get("active") === "true", user.name]);
  revalidatePath("/admin/products");
}

export async function setStatus(_: FormState, f: FormData): Promise<FormState> {
  await requireAccess("orders_edit");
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
  await requireAccess("orders_edit");
  const id = String(f.get("id"));
  try { await markPhoto(id, f.get("sent") === "true"); } catch (e) { if (e instanceof UserError) return { error: e.message }; throw e; }
  revalidatePath(`/admin/orders/${id}`);
  return {};
}
export async function toggleReview(f: FormData) {
  await requireAccess("reviews_edit");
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
  const social = SOCIAL.map((x) => ({ label: x.label, link: socialLink(x.id, text(f, x.id, 300)) })), wrong = social.find((x) => x.link === null);
  if (wrong) return { error: `This is not a page on ${wrong.label}. Write your ${wrong.label} name, or paste the link of your page.` };
  await query(`update settings set delivery_fee=$1, free_delivery_over=$2, whatsapp=$3, email=$4, photo_promise=$5, instagram=$6, facebook=$7, tiktok=$8 where id=1`,
    [fee, free, whatsapp, email, f.get("photo_promise") === "on", ...social.map((x) => x.link)]);
  revalidatePath("/admin/settings");
  return { ok: "Saved. The shop shows it now." };
}

export async function saveSale(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(f, "sale_name", 40), percent = whole(f, "sale_percent"), category = text(f, "sale_category", 10), starts = text(f, "sale_starts", 10), ends = text(f, "sale_ends", 10);
  if (!(percent >= 1 && percent <= 90)) return { error: "Enter a discount from 1 to 90 percent." };
  if (category && !isCategory(category)) return { error: "Choose which watches are in the sale." };
  if ((starts && !isDay(starts)) || (ends && !isDay(ends))) return { error: "Choose a date from the calendar." };
  if (ends && ends < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })) return { error: "The last day is already over. Choose a later one." };
  if (starts && ends && ends < starts) return { error: "The last day is before the first day." };
  await query("update settings set sale_name=$1, sale_percent=$2, sale_category=$3, sale_starts=$4::date, sale_ends=$5::date where id=1", [name, percent, category, starts || null, ends || null]);
  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}
export async function endSale() {
  await requireAdmin();
  await query("update settings set sale_name='', sale_percent=0, sale_category='', sale_starts=null, sale_ends=null where id=1");
  revalidatePath("/admin", "layout");
}

export async function saveCustomerCard(_: FormState, f: FormData): Promise<FormState> {
  await requireAccess("customers_edit");
  const c = await customerById(String(f.get("id")));
  if (!c) return { error: "Customer not found." };
  const label = String(f.get("label") ?? ""), day = text(f, "follow_up", 10), about = text(f, "follow_up_about", 200);
  if (!Object.hasOwn(LABELS, label)) return { error: "Choose a label." };
  if (day && !isDay(day)) return { error: "Choose a date from the calendar." };
  if (about && !day) return { error: "Choose the day for this reminder too." };
  await saveCustomer(c.phone, { label: label as Customer["label"], follow_up: day || null, follow_up_about: about });
  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}
export async function finishFollowUp(f: FormData) {
  await requireAccess("customers_edit");
  const c = await customerById(String(f.get("id")));
  if (c) await followUpDone(c.phone);
  revalidatePath("/admin", "layout");
}
export async function writeNote(_: FormState, f: FormData): Promise<FormState> {
  await requireAccess("customers_edit");
  const c = await customerById(String(f.get("id"))), body = text(f, "body", 1000);
  if (!c) return { error: "Customer not found." };
  if (!body) return { error: "Write something first." };
  await addNote(c.phone, body);
  revalidatePath("/admin/customers", "layout");
  return {};
}
export async function deleteNote(f: FormData) {
  await requireAdmin();
  for (const id of ids(f)) await removeNote(id);
  revalidatePath("/admin/customers", "layout");
}

export async function createStaff(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(f, "name", 60), email = text(f, "email", 200).toLowerCase(), password = String(f.get("password") ?? "");
  if (name.length < 2) return { error: "Enter your colleague's name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a full email address." };
  if (password.length < 10 || password.length > 200) return { error: "Use a password of at least 10 characters." };
  if (isOwnerEmail(email)) return { error: "This is your own login. Use another email for your colleague." };
  const access = accessOf(f);
  if (!access.length) return { error: "Choose at least one thing your colleague may open." };
  if (!(await addStaff({ name, email, password, access }))) return { error: "A colleague with this email already exists." };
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
export async function changeStaffAccess(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const [id] = ids(f), access = accessOf(f);
  if (!id) return { error: "Colleague not found." };
  if (!access.length) return { error: "Choose at least one thing. To stop all access, remove the colleague." };
  await setStaffAccess(id, access);
  revalidatePath("/admin/staff");
  return { ok: "Saved. It works from now on." };
}
export async function deleteStaff(f: FormData) {
  await requireAdmin();
  for (const id of ids(f)) await removeStaff(id);
  revalidatePath("/admin/staff");
}
