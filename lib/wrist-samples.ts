import type { Mark } from "./wrist.ts";

/** Where the watch sits in each sample photo. Your own photos are marked in admin ("Set for wrist"). */
export const SAMPLE_MARKS: Record<string, Mark> = {
  "aurum-42-1": { x: 0.4931, y: 0.5769, r: 0.1634, turn: 34.5, tall: 1, band: 0.48 },
  "rosalind-34-1": { x: 0.4447, y: 0.5561, r: 0.194, turn: -27, tall: 1.12, band: 0.45 },
  "calibre-skeleton-1": { x: 0.4896, y: 0.5432, r: 0.2052, turn: -25, tall: 1.03, band: 0.55 },
  "nocturne-roman-1": { x: 0.4918, y: 0.6038, r: 0.3, turn: 7, tall: 1.12, band: 0 },
  "vermilion-30-1": { x: 0.4509, y: 0.6339, r: 0.1274, turn: -66, tall: 1, band: 0.5 },
  "aurum-chrono-1": { x: 0.3438, y: 0.6171, r: 0.2778, turn: 81, tall: 1.3, band: 0 },
  "orbit-smart-1": { x: 0.333, y: 0.6629, r: 0.2098, turn: 88, tall: 1.06, band: 0, round: true },
  "verdant-gold-1": { x: 0.552, y: 0.6452, r: 0.185, turn: 0, tall: 1.03, band: 0.47 },
  "linea-38-1": { x: 0.5106, y: 0.6098, r: 0.1035, turn: 0, tall: 1.03, band: 0.5 },
  "halo-white-1": { x: 0.5672, y: 0.6299, r: 0.2, turn: 2, tall: 1, band: 0 },
  "taupe-32-1": { x: 0.53, y: 0.64, r: 0.2186, turn: 7, tall: 1, band: 0 },
  "frame-black-1": { x: 0.5224, y: 0.7532, r: 0.2322, turn: -100, tall: 1, band: 0 },
};

/** The marked photos of a watch. "/samples/aurum-42-1-silver.webp" has the same place as "aurum-42-1". */
export function marksOf(p: { images: string[]; wrist_marks: Record<string, Mark> }) {
  const sample = (u: string) => (u.startsWith("/samples/") ? SAMPLE_MARKS[/^\/samples\/(.+-\d)(?:-[a-z]+)?\.webp$/.exec(u)?.[1] ?? ""] : undefined);
  return Object.fromEntries(p.images.flatMap((u) => { const m = p.wrist_marks[u] ?? sample(u); return m ? [[u, m]] : []; }));
}
