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

/**
 * Where the watch is in a photo, so the real watch can be laid on the wrist.
 * x, y: middle of the dial, measured in photo widths. r: half the case, in photo widths. turn: degrees until 12 is on top.
 * tall: stretch for a photo taken from the side. band: half the strap width compared to the case, 0 when the strap is drawn.
 * round: a smart watch with a round case. Other smart watches are cut out as a rounded square.
 */
export type Mark = { x: number; y: number; r: number; turn: number; tall: number; band: number; round?: true };
export const MARK_LIMITS: Record<Exclude<keyof Mark, "round">, [number, number]> = { x: [0, 1], y: [0, 4], r: [0.03, 1], turn: [-180, 180], tall: [0.7, 1.8], band: [0, 0.9] };
export const FIRST_MARK: Mark = { x: 0.5, y: 0.6, r: 0.2, turn: 0, tall: 1, band: 0.5 };
/** Reads a mark sent by the admin form. Null when something is missing or out of range. */
export function readMark(json: string): Mark | null {
  try {
    const v = JSON.parse(json), keys = Object.keys(MARK_LIMITS) as (keyof typeof MARK_LIMITS)[];
    const fine = keys.every((k) => typeof v[k] === "number" && v[k] >= MARK_LIMITS[k][0] && v[k] <= MARK_LIMITS[k][1]);
    return fine ? ({ ...Object.fromEntries(keys.map((k) => [k, Math.round(v[k] * 10000) / 10000])), ...(v.round === true && { round: true }) } as Mark) : null;
  } catch { return null; }
}
/** Moves the photo under the fixed outline. dx and dy are in half cases. */
export function moveMark(m: Mark, dx: number, dy: number): Mark {
  const a = (m.turn * Math.PI) / 180, down = dy / m.tall;
  const keep = (k: "x" | "y", v: number) => Math.min(MARK_LIMITS[k][1], Math.max(MARK_LIMITS[k][0], v));
  return { ...m, x: keep("x", m.x - m.r * (Math.cos(a) * dx + Math.sin(a) * down)), y: keep("y", m.y - m.r * (Math.cos(a) * down - Math.sin(a) * dx)) };
}
