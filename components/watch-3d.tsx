"use client";
import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { photosFor, type Product } from "@/lib/shared";
import { watchDrawer } from "@/lib/watch-gl";
import { look, type Mark } from "@/lib/wrist";

export type Watch = Pick<Product, "name" | "category" | "strap" | "images" | "photo_colors" | "colors">;
type Marks = Record<string, Mark>;
/** Only a watch with a marked photo ("Set for wrist" in admin) can be shown in 3D. */
export const can3d = (p: Watch, marks: Marks, color: string) => photosFor(p, color).some((u) => marks[u]);
/** A strap taken from a photo keeps the colour of that photo, so the drawn sides must match it and not the chosen colour. */
export const shownIn = (p: Pick<Watch, "photo_colors" | "colors">, mark: Mark, src: string, color: string) => (mark.band ? p.photo_colors[src] || p.colors[0] || color : color);
const START = { x: -8, y: -24 };

/** A watch to turn by finger, mouse or slider. It stays still until someone turns it. */
export function Turnable({ p, marks, color }: { p: Watch; marks: Marks; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), last = useRef({ x: 0, y: 0 });
  // want: where the visitor turned it. now: where it is drawn, always a little behind, so that it moves with weight.
  const view = useRef({ want: { ...START }, now: { ...START }, wake: () => {} });
  const [angle, setAngle] = useState(START.y), [held, setHeld] = useState(false), [state, setState] = useState<"wait" | "ready" | "failed">("wait");
  const src = photosFor(p, color).find((u) => marks[u]), shown = src ? shownIn(p, marks[src], src, color) : "", mark = src ? JSON.stringify(marks[src]) : "", square = p.category === "smart" && !(src && marks[src].round);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !src) return;
    let drawer: Awaited<ReturnType<typeof watchDrawer>> = null, frame = 0, before = 0, gone = false;
    const v = view.current;
    const paint = (t: number) => {
      frame = 0;
      if (!drawer) return;
      const k = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 1 - Math.exp(-(before ? Math.min(200, t - before) : 16) / 90);
      before = t;
      v.now.x += (v.want.x - v.now.x) * k; v.now.y += (v.want.y - v.now.y) * k;
      drawer.draw(v.now.x, v.now.y);
      if (Math.abs(v.want.x - v.now.x) + Math.abs(v.want.y - v.now.y) > 0.05) wake(); else before = 0;
    };
    const wake = () => { if (!frame && !gone) frame = requestAnimationFrame(paint); };
    v.wake = wake;
    const build = () => watchDrawer(el, { src: getImageProps({ src, alt: "", width: 1200, height: 1500, quality: 88 }).props.src, mark: JSON.parse(mark), square, look: look(p.strap, shown) }, () => gone).catch(() => null)
      .then((made) => { if (gone) { made?.free(); return; } drawer = made; setState(made ? "ready" : "failed"); wake(); });
    const size = new ResizeObserver(wake), lost = (e: Event) => { e.preventDefault(); drawer = null; };
    build(); size.observe(el);
    el.addEventListener("webglcontextlost", lost); el.addEventListener("webglcontextrestored", build);
    return () => { gone = true; cancelAnimationFrame(frame); size.disconnect(); el.removeEventListener("webglcontextlost", lost); el.removeEventListener("webglcontextrestored", build); drawer?.free(); };
  }, [src, mark, square, shown, p.strap]);

  const round = (y: number) => ((((Math.round(y) + 180) % 360) + 360) % 360) - 180;
  return (
    <div className="flex h-full flex-col p-4 sm:p-6">
      <div className={`relative min-h-0 flex-1 touch-pan-y select-none ${held ? "cursor-grabbing" : "cursor-grab"}`} role="img" aria-label={`${p.name} in 3D`}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); last.current = { x: e.clientX, y: e.clientY }; setHeld(true); }}
        onPointerMove={(e) => {
          if (!held) return;
          const v = view.current, dx = e.clientX - last.current.x, dy = e.clientY - last.current.y;
          last.current = { x: e.clientX, y: e.clientY };
          v.want = { x: Math.max(-65, Math.min(50, v.want.x - dy * 0.4)), y: v.want.y + dx * 0.55 };
          setAngle(v.want.y); v.wake();
        }}
        onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
        <canvas ref={canvas} className={`absolute inset-0 size-full transition-opacity duration-500 ${state === "ready" ? "" : "opacity-0"}`} />
        {state === "failed" && <p className="absolute inset-0 grid place-items-center text-center">This browser cannot show 3D. Please see the photos.</p>}
      </div>
      {state !== "failed" && <label className="mx-auto block w-56 max-w-full text-center text-sm"><span className="block">Drag to turn</span>
        <input type="range" min={-180} max={180} value={round(angle)} onChange={(e) => { const v = view.current, y = Number(e.target.value); v.want = { ...v.want, y: v.want.y + (((y - v.want.y) % 360) + 540) % 360 - 180 }; setAngle(y); v.wake(); }} aria-label={`Turn ${p.name}`} aria-valuetext={`${round(angle)} degrees`} className="h-10 w-full cursor-pointer accent-gold" /></label>}
      <p className="text-center text-xs text-navy-soft">{shown !== color && `Shown in ${shown.toLowerCase()}. `}Made from the photo. Sides and back are drawn.</p>
    </div>
  );
}
