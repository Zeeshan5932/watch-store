"use client";
import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { photosFor, type Category, type Product } from "@/lib/shared";
import { caseSize, type Fit, fitOf, goodSizes, look, type Mark, usualWrist, WRIST_MAX, WRIST_MIN, wristWidth } from "@/lib/wrist";
import { VIEW, watchDrawer } from "@/lib/watch-gl";
import { shownIn } from "./watch-3d";
import { useColour } from "./colour";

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

export function Wrist({ p, marks }: { p: Pick<Product, "name" | "category" | "dial_size" | "strap" | "images" | "photo_colors" | "colors">; marks: Record<string, Mark> }) {
  const { name, category, strap } = p, [color] = useColour(), [full, setFull] = useState(false), [real, setReal] = useState(true);
  const cm = useSyncExternalStore(subscribe, read, () => null) ?? usualWrist(category);
  const size = caseSize(p.dial_size);
  if (!size) return null;
  const photos = photosFor(p, color), marked = photos.find((u) => marks[u]);
  const square = category === "smart" && !(marked && marks[marked].round);
  const [title, text] = SAY[fitOf(size, cm, square)], [from, to] = goodSizes(cm);
  return (
    <section id="wrist" className="mx-auto mt-16 max-w-6xl scroll-mt-24 overflow-clip bg-navy-deep text-white lg:mt-24 lg:grid lg:grid-cols-[1.3fr_1fr] lg:items-center">
      <div className="relative">
        <Drawing key={full ? "person" : "wrist"} scene={SCENES[category === "women" ? "woman" : "man"][full ? "person" : "wrist"]} measure={!full} cm={full ? usualWrist(category) : cm} grows={!full} onDrawn={setReal} size={size} square={square} colors={look(strap, marked ? shownIn(p, marks[marked], marked, color) : color)} photo={marked ? { src: marked, mark: marks[marked] } : undefined}
          label={`${name}, ${size} mm, ${full ? "worn by a model" : `on a ${cm} cm wrist`}`} />
        <div role="group" aria-label="Choose the view" className="mx-5 mt-5 flex w-fit rounded bg-white/15 p-1 sm:absolute sm:top-4 sm:left-8 sm:m-0 sm:bg-navy-deep/60 sm:backdrop-blur-md lg:top-5 lg:left-5">{([["On wrist", false], ["Full photo", true]] as const).map(([t, v]) => <button key={t} type="button" aria-pressed={full === v} onClick={() => setFull(v)} className="min-h-11 rounded-sm px-4 font-medium aria-pressed:bg-white aria-pressed:text-navy-deep">{t}</button>)}</div>
      </div>
      <div className="px-5 pt-8 pb-12 sm:px-8 lg:px-10 lg:py-8">
        <h2 className="text-3xl sm:text-4xl">See it on your wrist</h2>
        <label className="mt-6 block">
          <span className="flex items-baseline justify-between gap-4"><span>Around your wrist</span><span className="text-xl tabular-nums">{cm} cm <span className="text-base text-white/75">({(cm / 2.54).toFixed(1)} in)</span></span></span>
          <input type="range" min={WRIST_MIN} max={WRIST_MAX} step={0.5} value={cm} onChange={(e) => save(Number(e.target.value))} aria-valuetext={`${cm} centimetres`} className="mt-2 h-11 w-full cursor-pointer accent-gold-light" />
        </label>
        <div role="status" className="mt-6"><p className="font-display text-2xl">{title}</p><p className="mt-1 text-white/80">{text}</p></div>
        <p className="mt-5 text-white/80">{name} is {size} mm. On your wrist, round watches from {from} to {to} mm fit well.</p>
        <details className="mt-5"><summary className="link w-fit cursor-pointer list-none py-2.5">How to measure your wrist</summary><p className="mt-2 max-w-prose text-white/80">Put a strip of paper around your wrist, where you wear a watch. Mark the place where it meets, then measure the strip with a ruler.</p></details>
        <p className="mt-5 text-sm text-white/75">{full ? `The model has a ${usualWrist(category)} cm wrist. ` : ""}{marked && real ? "The watch is made from its photo and shown at its true size. Light and angle can look a little different." + (marks[marked].band ? "" : " The strap is drawn. See the photos above for the real one.") : "The drawn watch shows the size on a model, not the exact design."}</p>
      </div>
    </section>
  );
}

/**
 * Real photos the watch is laid on. x, y: where the watch sits. wide: how wide the wrist is there, in photo pixels.
 * turn: which way 12 points. sun and tone: where the light in the photo comes from, and its colour. The old watch was removed from the two portraits.
 */
type Scene = { src: string; w: number; h: number; x: number; y: number; wide: number; turn: number; sun: [number, number, number]; tone: [number, number, number] };
const SCENES: Record<"man" | "woman", { wrist: Scene; person: Scene }> = {
  man: { wrist: { src: "/photos/wrist-man.webp", w: 1440, h: 1200, x: 425, y: 601, wide: 516, turn: 0, sun: [0.5, -0.45, 0.6], tone: [0.84, 0.79, 0.74] }, person: { src: "/photos/wear-man.webp", w: 1600, h: 1333, x: 816, y: 1172, wide: 200, turn: -109, sun: [-0.6, -0.3, 0.6], tone: [0.82, 0.8, 0.8] } },
  woman: { wrist: { src: "/photos/wrist-woman.webp", w: 1440, h: 1200, x: 745, y: 617, wide: 492, turn: 0, sun: [-0.2, 0.55, 0.75], tone: [0.98, 0.96, 0.94] }, person: { src: "/photos/wear-woman.webp", w: 1600, h: 1333, x: 868, y: 1202, wide: 184, turn: -104.5, sun: [-0.3, -0.5, 0.75], tone: [1, 1, 1] } },
};
const pc = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * The watch keeps its size on the screen, and the photo of the wrist grows and shrinks around it.
 * At the thinnest wrist the photo just fills the frame, so it never leaves an empty edge.
 */
function Drawing({ scene, cm, grows, size, square, colors, photo, measure, label, onDrawn }: { scene: Scene; cm: number; grows: boolean; size: number; square: boolean; colors: ReturnType<typeof look>; photo?: { src: string; mark: Mark }; measure: boolean; label: string; onDrawn: (real: boolean) => void }) {
  const wrist = wristWidth(cm), unit = scene.wide / (grows ? wristWidth(WRIST_MIN) : wrist), r = size / 2, half = square ? r * 0.86 : r;
  const canvas = useRef<HTMLCanvasElement>(null), [real, setReal] = useState<boolean>();
  const src = photo && getImageProps({ src: photo.src, alt: "", width: 1200, height: 1500, quality: 88 }).props.src;
  const loop = +(wrist / 2 / r).toFixed(3), fit = useRef({ loop, redraw: () => {} }), job = JSON.stringify(photo && { src, mark: photo.mark, square, look: colors, sun: turned(scene.sun, -scene.turn), tone: scene.tone });
  useEffect(() => { fit.current.loop = loop; fit.current.redraw(); }, [loop]);
  useEffect(() => {
    const el = canvas.current, strap = fit.current;
    if (!el) return;
    let gone = false, drawer: Awaited<ReturnType<typeof watchDrawer>> = null;
    const draw = () => drawer?.draw(0, 0), redraw = () => { drawer?.fit(strap.loop); draw(); }, size = new ResizeObserver(draw);
    const build = () => watchDrawer(el, JSON.parse(job), () => gone).catch(() => null).then((d) => { if (gone) { d?.free(); return; } drawer = d; strap.redraw = redraw; redraw(); setReal(Boolean(d)); onDrawn(Boolean(d)); });
    const lost = (e: Event) => { e.preventDefault(); drawer = null; };
    // Made when it comes near the screen.
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); build(); } }, { rootMargin: "300px" });
    seen.observe(el); size.observe(el); el.addEventListener("webglcontextlost", lost); el.addEventListener("webglcontextrestored", build);
    return () => { gone = true; strap.redraw = () => {}; seen.disconnect(); size.disconnect(); el.removeEventListener("webglcontextlost", lost); el.removeEventListener("webglcontextrestored", build); drawer?.free(); };
  }, [job, onDrawn]);
  const high = (VIEW * r * unit) / scene.h, wide = (VIEW * r * unit) / scene.w, drawn = !photo || real === false;
  const h = wrist / 2;
  return (
    <div role="img" aria-label={label} className="develop relative aspect-[6/5] overflow-hidden bg-navy-deep">
      <Image src={scene.src} alt="" fill quality={88} sizes="(min-width: 1024px) 900px, 160vw" className="object-cover transition-transform duration-300 ease-out" style={{ transformOrigin: `${pc(scene.x / scene.w)} ${pc(scene.y / scene.h)}`, transform: `scale(${(wrist * unit / scene.wide).toFixed(4)})` }} />
      <svg viewBox={`0 0 ${scene.w} ${scene.h}`} className="absolute inset-0 size-full">
        <defs><filter id="w-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.7" /></filter><clipPath id="w-arm"><rect x="-60" y={-h * 0.97} width="120" height={h * 1.94} /></clipPath></defs>
        <g transform={`translate(${scene.x} ${scene.y}) rotate(${scene.turn}) scale(${unit})`}>
          {/* The shadow falls on the skin only, away from the light. */}
          <g clipPath="url(#w-arm)"><Shadow half={half} r={r} square={square} h={h} at={turned(scene.sun, -scene.turn)} /></g>
          {drawn && <DrawnWatch r={r} w={half} h={h} square={square} colors={colors} />}
          {measure && <g transform={`translate(${half + 8} 0)`}><path d={`M0 ${-r}V${r}M-2 ${-r}h4M-2 ${r}h4`} fill="none" stroke="#fff" strokeWidth=".4" /><text x="3" y="1.6" fill="#fff" fontSize="4.4" fontWeight="600">{size} mm</text></g>}
        </g>
      </svg>
      {photo && <canvas ref={canvas} className={`absolute transition-opacity duration-500 ${real ? "" : "opacity-0"}`} style={{ width: pc(wide), height: pc(high), left: pc(scene.x / scene.w - wide / 2), top: pc(scene.y / scene.h - high / 2), rotate: `${scene.turn}deg` }} />}
    </div>
  );
}
/** A direction, turned in the plane of the photo. */
function turned([x, y, z]: [number, number, number], deg: number): [number, number, number] {
  const a = (deg * Math.PI) / 180;
  return [+(x * Math.cos(a) - y * Math.sin(a)).toFixed(3), +(x * Math.sin(a) + y * Math.cos(a)).toFixed(3), z];
}
function Shadow({ half, r, square, h, at }: { half: number; r: number; square: boolean; h: number; at: [number, number, number] }) {
  const x = -at[0] * 5, y = -at[1] * 5, band = half * (square ? 0.72 : 0.54);
  return (
    <g filter="url(#w-soft)" fill="#160a04">
      <rect x={-band + x * 0.35 - 0.6} y={-h * 0.88} width={band * 2 + 1.2} height={h * 1.76} fillOpacity=".6" />
      <rect x={-half + x - 0.5} y={-r + y - 0.5} width={half * 2 + 1} height={r * 2 + 1} rx={square ? r * 0.36 : r + 0.5} fillOpacity=".55" />
    </g>
  );
}
/** For a watch without a marked photo, or a browser without 3D. */
function DrawnWatch({ r, w, h, square, colors }: { r: number; w: number; h: number; square: boolean; colors: ReturnType<typeof look> }) {
  const band = square ? w * 0.72 : r * 0.52, lug = square ? r : r * 1.19, end = Math.max(h, lug) + 0.6;
  const dark = colors.metal || square, dial = square ? "#090b10" : dark ? "#10182b" : "#f3f1ec", ink = dark ? "#f3f1ec" : "#16181d";
  const at = (deg: number, len: number) => { const a = (deg * Math.PI) / 180; return { x2: +(Math.sin(a) * len).toFixed(2), y2: +(-Math.cos(a) * len).toFixed(2) }; };
  const strap = `M${-band} ${r * 0.8}H${band}L${band * 0.95} ${end}Q0 ${end + 1.4} ${-band * 0.95} ${end}Z`;
  return (
    <>
      <defs>
        <linearGradient id="w-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <linearGradient id="w-wrap" x1="0" y1={r * 0.9} x2="0" y2={end} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient>
        <pattern id="w-links" width="60" height="3.4" patternUnits="userSpaceOnUse"><path d="M0 .3H60" stroke="#000" strokeOpacity=".35" strokeWidth=".45" /><path d="M0 .8H60" stroke="#fff" strokeOpacity=".25" strokeWidth=".35" /></pattern>
      </defs>
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(1 ${s})`}>
          <path d={strap} fill={colors.strap} />
          {colors.metal ? <path d={strap} fill="url(#w-links)" /> : !square && [-1, 1].map((k) => <path key={k} d={`M${k * band * 0.84} ${lug}L${k * band * 0.8} ${end}`} stroke="#fff" strokeOpacity=".45" strokeWidth=".4" strokeDasharray="1.3 .9" />)}
          <path d={strap} fill="url(#w-wrap)" />
          {!square && [-1, 1].map((k) => <path key={k} d={`M${k * band} ${r * 0.7}L${k * band * 1.22} ${r * 0.7}L${k * band * 1.12} ${lug}H${k * band * 0.98}Z`} fill={colors.case} stroke="#000" strokeOpacity=".3" strokeWidth=".25" />)}
        </g>
      ))}
      {square ? (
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
    </>
  );
}
