"use client";
import { useSyncExternalStore } from "react";
import type { Category } from "@/lib/shared";
import { caseSize, type Fit, fitOf, goodSizes, look, usualWrist, WRIST_MAX, WRIST_MIN, wristWidth } from "@/lib/wrist";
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

export function Wrist({ name, category, dialSize, strap }: { name: string; category: Category; dialSize: string; strap: string }) {
  const [color] = useColour();
  const cm = useSyncExternalStore(subscribe, read, () => null) ?? usualWrist(category);
  const size = caseSize(dialSize), square = category === "smart";
  if (!size) return null;
  const [title, text] = SAY[fitOf(size, cm, square)], [from, to] = goodSizes(cm);
  return (
    <section id="wrist" className="mt-20 overflow-hidden bg-navy-deep text-white lg:mt-0 lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center">
      <Drawing cm={cm} size={size} square={square} colors={look(strap, color)} label={`Drawing of a ${size} mm watch on a ${cm} cm wrist`} />
      <div className="px-5 pt-10 pb-16 sm:px-8 lg:px-16 lg:py-24 xl:px-20">
        <h2 className="text-4xl sm:text-5xl">See it on your wrist</h2>
        <label className="mt-8 block">
          <span className="flex items-baseline justify-between gap-4"><span>Around your wrist</span><span className="text-xl tabular-nums">{cm} cm <span className="text-base text-white/75">({(cm / 2.54).toFixed(1)} in)</span></span></span>
          <input type="range" min={WRIST_MIN} max={WRIST_MAX} step={0.5} value={cm} onChange={(e) => save(Number(e.target.value))} aria-valuetext={`${cm} centimetres`} className="mt-2 h-11 w-full cursor-pointer accent-gold-light" />
        </label>
        <div role="status" className="mt-6"><p className="font-display text-3xl">{title}</p><p className="mt-2 text-lg text-white/80">{text}</p></div>
        <p className="mt-5 text-white/80">{name} is {size} mm. On your wrist, round watches from {from} to {to} mm fit well.</p>
        <details className="mt-5"><summary className="link w-fit cursor-pointer list-none py-2.5">How to measure your wrist</summary><p className="mt-2 max-w-prose text-white/80">Put a strip of paper around your wrist, where you wear a watch. Mark the place where it meets, then measure the strip with a ruler.</p></details>
        <p className="mt-5 text-sm text-white/75">The drawing shows the size, not the exact design. Every wrist is a little different.</p>
      </div>
    </section>
  );
}

/** One unit is one millimetre, so the watch and the wrist always keep their true proportion. */
function Drawing({ cm, size, square, colors, label }: { cm: number; size: number; square: boolean; colors: ReturnType<typeof look>; label: string }) {
  const h = wristWidth(cm) / 2, r = size / 2, w = square ? r * 0.86 : r, band = square ? w * 0.72 : r * 0.52;
  const lug = square ? r : r * 1.19, end = Math.max(h, lug) + 1.5;
  const dark = colors.metal || square, dial = square ? "#090b10" : dark ? "#10182b" : "#f3f1ec", ink = dark ? "#f3f1ec" : "#16181d";
  const at = (deg: number, len: number) => { const a = (deg * Math.PI) / 180; return { x2: +(Math.sin(a) * len).toFixed(2), y2: +(-Math.cos(a) * len).toFixed(2) }; };
  return (
    <svg viewBox="-100 -58 200 116" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block aspect-[5/4] w-full sm:aspect-[16/10]">
      <defs>
        <linearGradient id="w-skin" x1="0" y1={-h} x2="0" y2={h * 1.15} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#6d4530" /><stop offset=".2" stopColor="#ad7a5a" /><stop offset=".45" stopColor="#c69473" /><stop offset=".75" stopColor="#a87354" /><stop offset="1" stopColor="#5a3726" /></linearGradient>
        <linearGradient id="w-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset=".7" stopColor="#000" stopOpacity=".08" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient>
        <linearGradient id="w-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <radialGradient id="w-shade"><stop offset=".6" stopColor="#1a0d06" stopOpacity=".6" /><stop offset="1" stopColor="#1a0d06" stopOpacity="0" /></radialGradient>
        <pattern id="w-links" width="60" height="3.4" patternUnits="userSpaceOnUse"><path d="M0 .3H60" stroke="#000" strokeOpacity=".35" strokeWidth=".45" /><path d="M0 .8H60" stroke="#fff" strokeOpacity=".25" strokeWidth=".35" /></pattern>
      </defs>

      <path fill="url(#w-skin)" d={`M-110 ${-h * 1.2}C-60 ${-h * 1.1} -30 ${-h} 0 ${-h}C26 ${-h} 48 ${-h * 1.06} 110 ${-h * 1.3}V${h * 1.62}C78 ${h * 1.6} 56 ${h * 1.14} 30 ${h * 1.03}C20 ${h} 10 ${h} 0 ${h}C-30 ${h} -60 ${h * 1.1} -110 ${h * 1.2}Z`} />
      {[["#eef0f3", -45, 1.12], ["#22375f", -56, 1.27]].map(([fill, x, k]) => {
        const e = h * Number(k), d = `M-112 ${-e}H${x}Q${Number(x) + 5} 0 ${x} ${e}H-112Z`;
        return <g key={x}><path d={d} fill={String(fill)} /><path d={d} fill="url(#w-cloth)" /></g>;
      })}

      <ellipse cx="1.5" cy="2" rx={w * 1.35} ry={r * 1.35} fill="url(#w-shade)" />
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(1 ${s})`}>
          <path d={`M${-band} ${r * 0.8}H${band}L${band * 0.93} ${end}H${-band * 0.93}Z`} fill={colors.strap} />
          {colors.metal ? <path d={`M${-band} ${r * 0.8}H${band}L${band * 0.93} ${end}H${-band * 0.93}Z`} fill="url(#w-links)" />
            : !square && [-1, 1].map((k) => <path key={k} d={`M${k * band * 0.84} ${lug}L${k * band * 0.79} ${end}`} stroke="#fff" strokeOpacity=".45" strokeWidth=".4" strokeDasharray="1.3 .9" />)}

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
      <g stroke="#fff" strokeWidth=".45"><path d={`M${w + 7} ${-r}V${r}M${w + 5} ${-r}h4M${w + 5} ${r}h4`} fill="none" /></g>
      <text x={w + 10.5} y="1.8" fill="#fff" fontSize="5.4" fontWeight="600">{size} mm</text>
    </svg>
  );
}
