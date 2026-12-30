// What a colleague may open in the admin. Safe to use in server and browser code.
export const SECTIONS = [
  { id: "dashboard", label: "Dashboard", href: "/admin", look: "See sales and best sellers" },
  { id: "watches", label: "Watches", href: "/admin/products", look: "Only look", edit: "Add and change" },
  { id: "orders", label: "Orders", href: "/admin/orders", look: "Only look", edit: "Confirm, ship and cancel" },
  { id: "customers", label: "Customers", href: "/admin/customers", look: "Only look", edit: "Add notes and reminders" },
  { id: "reviews", label: "Reviews", href: "/admin/reviews", look: "Only look", edit: "Hide and show" },
] as const;
export type Section = (typeof SECTIONS)[number]["id"];
export type Access = Section | `${Exclude<Section, "dashboard">}_edit`;
/** The owner sees everything. Staff only what the owner chose. Payments, settings, staff and deleting are for the owner only. */
export type User = { role: "owner" | "staff"; name: string; access: string[] };

export const can = (user: User, what: Access) => user.role === "owner" || user.access.includes(what);
/** Reads the choices of the staff form. Changing always includes looking, and anything unknown is dropped. */
export function readAccess(choice: (section: Section) => unknown): string[] {
  return SECTIONS.flatMap((s) => {
    const v = choice(s.id);
    return v === "edit" && "edit" in s ? [s.id, `${s.id}_edit`] : v === "look" ? [s.id] : [];
  });
}
/** "Watches: Add and change. Orders: Only look" */
export const accessText = (access: string[]) => SECTIONS.filter((s) => access.includes(s.id))
  .map((s) => `${s.label}: ${("edit" in s && access.includes(`${s.id}_edit`) ? s.edit : s.look).toLowerCase()}`).join(". ") || "Nothing yet";
/** The first page this person may open. */
export const homeOf = (user: User) => SECTIONS.find((s) => can(user, s.id))?.href ?? "/";
