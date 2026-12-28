// Size advice for the wrist drawing. All lengths are millimetres unless the name says cm.
import { colorHex, COLORS, type Category } from "./shared.ts";

export const WRIST_MIN = 13, WRIST_MAX = 21;
export const usualWrist = (c: Category) => (c === "women" ? 15.5 : c === "men" || c === "sports" ? 17.5 : 17);

/** "42 mm" -> 42. Undefined when the text has no believable size. */
export function caseSize(text: string) {
  const n = Number(/(\d+(?:\.\d+)?)\s*mm/i.exec(text)?.[1]);
  return n >= 18 && n <= 60 ? n : undefined;
}
/** Seen from above, a wrist is about a third as wide as the way around it. */
export const wristWidth = (cm: number) => cm * 10 * 0.345;

const SMALL = 0.55, WELL = 0.72, BOLD = 0.8;
export type Fit = "small" | "well" | "bold" | "large";
export function fitOf(size: number, cm: number, square = false): Fit {
  const part = (square ? size * 0.86 : size) / wristWidth(cm);
  return part < SMALL ? "small" : part <= WELL ? "well" : part <= BOLD ? "bold" : "large";
}
/** The round watches that suit this wrist, in whole millimetres. */
export const goodSizes = (cm: number) => [Math.ceil(wristWidth(cm) * SMALL), Math.floor(wristWidth(cm) * WELL)] as const;

const METALS = ["Silver", "Gold", "Rose gold"];
/** Colours for the drawing. On a leather strap, "Silver" means the case and "Brown" means the strap. */
export function look(strapText: string, color: string) {
  const metal = /steel|metal|bracelet|titanium|mesh/i.test(strapText);
  const named = COLORS.find((c) => strapText.toLowerCase().includes(c.name.toLowerCase()))?.name;
  if (metal) { const all = colorHex(color || named || "Silver"); return { metal, strap: all, case: all }; }
  return METALS.includes(color)
    ? { metal, strap: colorHex(named && !METALS.includes(named) ? named : "Black"), case: colorHex(color) }
    : { metal, strap: colorHex(color || named || "Brown"), case: colorHex("Silver") };
}
