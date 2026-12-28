"use client";
import { getImageProps } from "next/image";
import { useState, useSyncExternalStore } from "react";
import { photosFor, type Category, type Product } from "@/lib/shared";
import { caseSize, type Fit, fitOf, goodSizes, look, type Mark, usualWrist, WRIST_MAX, WRIST_MIN, wristWidth } from "@/lib/wrist";
import { useColour } from "./colour";
import { Outline, TurnedPhoto } from "./watch-cut";

// The wrist size stays in this browser, so the customer enters it once for every watch.
const KEY = "wrist-cm", listeners = new Set<() => void>();
let saved: number | null | undefined;
function read() {
  if (saved === undefined) {
    try { const n = Number(localStorage.getItem(KEY)); saved = n >= WRIST_MIN && n <= WRIST_MAX ? n : null; } catch { saved = null; }
  }
  return saved;
}
function save(cm: number) {
  saved = cm;
  try { localStorage.setItem(KEY, String(cm)); } catch { /* still works until the tab closes */ }
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

const SAY: Record<Fit, [string, string]> = {
  small: ["Small on you", "It sits light and leaves a lot of wrist free. Good if you like a delicate watch."],
  well: ["Fits you well", "The watch sits inside your wrist with space on both sides."],
  bold: ["Bold on you", "It covers most of your wrist. Good if you like a large watch."],
  large: ["Large on you", "The edges come close to the sides of your wrist. A smaller watch will be more comfortable."],
};

export function Wrist({ p, marks }: { p: Pick<Product, "name" | "category" | "dial_size" | "strap" | "images" | "photo_colors">; marks: Record<string, Mark> }) {
  const { name, category, strap } = p, [color] = useColour(), [full, setFull] = useState(false);
  const cm = useSyncExternalStore(subscribe, read, () => null) ?? usualWrist(category);
  const size = caseSize(p.dial_size);
  if (!size) return null;
  const photos = photosFor(p, color), marked = photos.find((u) => marks[u]);
  const square = category === "smart" && !(marked && marks[marked].round);
  const [title, text] = SAY[fitOf(size, cm, square)], [from, to] = goodSizes(cm);
  return (
    <section id="wrist" className="mt-20 overflow-hidden bg-navy-deep text-white lg:mt-0 lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center">
      <div className="relative">
        <Drawing key={full ? "person" : "wrist"} scene={SCENES[category === "women" ? "woman" : "man"][full ? "person" : "wrist"]} measure={!full} cm={cm} size={size} square={square} colors={look(strap, color)} photo={marked ? { src: marked, mark: marks[marked] } : undefined}
          label={`${name}, ${size} mm, ${full ? "worn by a model" : `on a ${cm} cm wrist`}`} />
        <div role="group" aria-label="Choose the view" className="mx-5 mt-5 flex w-fit rounded bg-white/15 p-1 sm:absolute sm:top-4 sm:left-8 sm:m-0 sm:bg-navy-deep/60 sm:backdrop-blur-md lg:top-6 lg:left-12">{([["On wrist", false], ["Full photo", true]] as const).map(([t, v]) => <button key={t} type="button" aria-pressed={full === v} onClick={() => setFull(v)} className="min-h-11 rounded-sm px-4 font-medium aria-pressed:bg-white aria-pressed:text-navy-deep">{t}</button>)}</div>
      </div>
      <div className="px-5 pt-10 pb-16 sm:px-8 lg:px-16 lg:py-14 xl:px-20">
        <h2 className="text-4xl sm:text-5xl">See it on your wrist</h2>
        <label className="mt-8 block">
          <span className="flex items-baseline justify-between gap-4"><span>Around your wrist</span><span className="text-xl tabular-nums">{cm} cm <span className="text-base text-white/75">({(cm / 2.54).toFixed(1)} in)</span></span></span>
          <input type="range" min={WRIST_MIN} max={WRIST_MAX} step={0.5} value={cm} onChange={(e) => save(Number(e.target.value))} aria-valuetext={`${cm} centimetres`} className="mt-2 h-11 w-full cursor-pointer accent-gold-light" />
        </label>
        <div role="status" className="mt-6"><p className="font-display text-3xl">{title}</p><p className="mt-2 text-lg text-white/80">{text}</p></div>
        <p className="mt-5 text-white/80">{name} is {size} mm. On your wrist, round watches from {from} to {to} mm fit well.</p>
        <details className="mt-5"><summary className="link w-fit cursor-pointer list-none py-2.5">How to measure your wrist</summary><p className="mt-2 max-w-prose text-white/80">Put a strip of paper around your wrist, where you wear a watch. Mark the place where it meets, then measure the strip with a ruler.</p></details>
        <p className="mt-5 text-sm text-white/75">{marked ? "The watch photo is placed on a model at its true size for your wrist. Light and angle can look a little different." + (marks[marked].band ? "" : " The strap is drawn. See the photos above for the real one.") : "The drawn watch shows the size on a model, not the exact design."}</p>
      </div>
    </section>
  );
}

/**
 * Real photos the watch is laid on. x, y: where the watch sits. wide: how wide the wrist is there, in photo pixels.
 * turn: which way 12 points. light: how bright the light in the photo is. The old watch was removed from the two portraits.
 */
type Scene = { src: string; w: number; h: number; x: number; y: number; wide: number; turn: number; light: number };
const SCENES: Record<"man" | "woman", { wrist: Scene; person: Scene }> = {
  man: { wrist: { src: "/photos/wrist-man.webp", w: 1440, h: 1200, x: 430, y: 600, wide: 517, turn: 0, light: 0.92 }, person: { src: "/photos/wear-man.webp", w: 1600, h: 1333, x: 816, y: 1172, wide: 200, turn: -109, light: 0.85 } },
  woman: { wrist: { src: "/photos/wrist-woman.webp", w: 1440, h: 1200, x: 480, y: 600, wide: 515, turn: 0, light: 1 }, person: { src: "/photos/wear-woman.webp", w: 1600, h: 1333, x: 868, y: 1202, wide: 184, turn: -104.5, light: 1 } },
};

/** Inside the watch one unit is one millimetre, scaled so that the wrist in the photo is as wide as the customer's. */
function Drawing({ scene, cm, size, square, colors, photo, measure, label }: { scene: Scene; cm: number; size: number; square: boolean; colors: ReturnType<typeof look>; photo?: { src: string; mark: Mark }; measure: boolean; label: string }) {
  const h = wristWidth(cm) / 2, r = size / 2, w = square ? r * 0.86 : r, band = square ? w * 0.72 : r * 0.52;
  const lug = square ? r : r * 1.19, end = Math.max(h, lug) + 0.6, unit = scene.wide / (h * 2);
  const dark = colors.metal || square, dial = square ? "#090b10" : dark ? "#10182b" : "#f3f1ec", ink = dark ? "#f3f1ec" : "#16181d";
  const at = (deg: number, len: number) => { const a = (deg * Math.PI) / 180; return { x2: +(Math.sin(a) * len).toFixed(2), y2: +(-Math.cos(a) * len).toFixed(2) }; };
  return (
    <svg viewBox={`0 0 ${scene.w} ${scene.h}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block aspect-square w-full sm:aspect-[6/5]">
      <defs>
        <linearGradient id="w-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <radialGradient id="w-shade"><stop offset=".6" stopColor="#1a0d06" stopOpacity=".6" /><stop offset="1" stopColor="#1a0d06" stopOpacity="0" /></radialGradient>
        <linearGradient id="w-wrap" x1="0" y1={r * 0.9} x2="0" y2={end} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient>
        <linearGradient id="w-edge" x1="0" y1="1" x2="0" y2={end / r} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient>
        <pattern id="w-links" width="60" height="3.4" patternUnits="userSpaceOnUse"><path d="M0 .3H60" stroke="#000" strokeOpacity=".35" strokeWidth=".45" /><path d="M0 .8H60" stroke="#fff" strokeOpacity=".25" strokeWidth=".35" /></pattern>
      </defs>
      <image href={getImageProps({ src: scene.src, alt: "", width: 960, height: 800, quality: 88 }).props.src} width={scene.w} height={scene.h} />
      <g transform={`translate(${scene.x} ${scene.y}) rotate(${scene.turn}) scale(${unit})`}>
      <g style={scene.light < 1 ? { filter: `brightness(${scene.light})` } : undefined}>
      <ellipse cx="1.5" cy="2" rx={w * 1.35} ry={r * 1.35} fill="url(#w-shade)" />
      {!photo?.mark.band && [1, -1].map((s) => (
        <g key={s} transform={`scale(1 ${s})`}>
          <path d={`M${-band} ${r * 0.8}H${band}L${band * 0.93} ${end}H${-band * 0.93}Z`} fill={colors.strap} />
          {colors.metal ? <path d={`M${-band} ${r * 0.8}H${band}L${band * 0.93} ${end}H${-band * 0.93}Z`} fill="url(#w-links)" />
            : !square && [-1, 1].map((k) => <path key={k} d={`M${k * band * 0.84} ${lug}L${k * band * 0.79} ${end}`} stroke="#fff" strokeOpacity=".45" strokeWidth=".4" strokeDasharray="1.3 .9" />)}
          <path d={`M${-band} ${r * 0.8}H${band}L${band * 0.93} ${end}H${-band * 0.93}Z`} fill="url(#w-wrap)" />
          {!square && !photo && [-1, 1].map((k) => <path key={k} d={`M${k * band} ${r * 0.7}L${k * band * 1.22} ${r * 0.7}L${k * band * 1.12} ${lug}H${k * band * 0.98}Z`} fill={colors.case} stroke="#000" strokeOpacity=".3" strokeWidth=".25" />)}
        </g>
      ))}
      {photo ? (
        <g transform={`scale(${r})`}>
          <clipPath id="w-cut"><Outline square={square} band={photo.mark.band} reach={end / r} /></clipPath>
          <g clipPath="url(#w-cut)"><TurnedPhoto src={getImageProps({ src: photo.src, alt: "", width: 640, height: 800, quality: 88 }).props.src} m={photo.mark} />
            {photo.mark.band > 0 && [1, -1].map((s) => <rect key={s} x="-1" y=".9" width="2" height={end / r} transform={`scale(1 ${s})`} fill="url(#w-edge)" />)}</g>
          <Outline square={square} band={0} reach={0} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth=".02" />
        </g>
      ) : square ? (
        <>
          <rect x={-w} y={-r} width={w * 2} height={r * 2} rx={w * 0.42} fill="#30333a" /><rect x={-w} y={-r} width={w * 2} height={r * 2} rx={w * 0.42} fill="url(#w-case)" />
          <rect x={-w * 0.9} y={-r * 0.91} width={w * 1.8} height={r * 1.82} rx={w * 0.34} fill={dial} />
          <text y={r * 0.17} textAnchor="middle" fill={ink} fontSize={r * 0.52} fontWeight="600">10:09</text>
        </>
      ) : (
        <>
          <rect x={r * 0.97} y={-r * 0.1} width={r * 0.14} height={r * 0.2} rx=".6" fill={colors.case} />
          <circle r={r} fill={colors.case} /><circle r={r} fill="url(#w-case)" /><circle r={r * 0.86} fill={dial} stroke="#000" strokeOpacity=".35" strokeWidth=".4" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} y1={-r * 0.78} y2={-r * (i % 3 ? 0.68 : 0.62)} transform={`rotate(${i * 30})`} stroke={ink} strokeWidth={i % 3 ? 0.45 : 0.9} />)}
          <line {...at(304, r * 0.44)} stroke={ink} strokeWidth="1.3" strokeLinecap="round" /><line {...at(54, r * 0.66)} stroke={ink} strokeWidth=".9" strokeLinecap="round" /><circle r="1.1" fill={ink} />
        </>
      )}
      </g>
      {measure && <><g stroke="#fff" strokeWidth=".45"><path d={`M${w + 7} ${-r}V${r}M${w + 5} ${-r}h4M${w + 5} ${r}h4`} fill="none" /></g>
      <text x={w + 10.5} y="1.8" fill="#fff" fontSize="5.4" fontWeight="600">{size} mm</text></>}
      </g>
    </svg>
  );
}
