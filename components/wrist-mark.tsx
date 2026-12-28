"use client";
import { useRef, useState } from "react";
import { FIRST_MARK, MARK_LIMITS, moveMark, type Mark } from "@/lib/wrist";
import { Outline, TurnedPhoto } from "./watch-cut";

const SLIDERS: [keyof typeof MARK_LIMITS, string, number][] = [["r", "Watch size", 0.001], ["turn", "Turn", 0.5], ["tall", "Side angle", 0.01], ["band", "Strap width", 0.01]];

/** Admin: the owner lays the watch in a photo under a fixed outline. The shop then cuts it out along that outline. */
export function WristMark({ src, initial, n }: { src: string; initial?: Mark; n: number }) {
  const [saved, setSaved] = useState(initial);
  const [m, setM] = useState(initial ?? FIRST_MARK);
  const [smart, setSmart] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), last = useRef<{ x: number; y: number } | null>(null);
  const open = (e: React.MouseEvent<HTMLButtonElement>) => {
    setSmart((e.currentTarget.form?.elements.namedItem("category") as HTMLSelectElement | null)?.value === "smart");
    setM(saved ?? FIRST_MARK);
    dialog.current?.showModal();
  };
  const drag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!last.current) return;
    const unit = 4 / e.currentTarget.getBoundingClientRect().width, dx = (e.clientX - last.current.x) * unit, dy = (e.clientY - last.current.y) * unit;
    last.current = { x: e.clientX, y: e.clientY };
    setM((v) => moveMark(v, dx, dy));
  };
  const step: Record<string, [number, number]> = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] };
  return (
    <div className="border-t border-line px-2 text-sm">
      <input type="hidden" name="wrist_mark" value={saved ? JSON.stringify(saved) : ""} />
      <button type="button" onClick={open} aria-label={`Set photo ${n} for the wrist`} className="min-h-11 underline underline-offset-4">{saved ? "On wrist: change" : "Set for wrist"}</button>
      <dialog ref={dialog} aria-label="Set for wrist" className="m-auto w-[min(30rem,calc(100%-1.5rem))] bg-white p-5 text-base text-navy sm:p-6">
        <h2 className="text-xl">Set for wrist</h2>
        <p className="mt-1 text-navy-soft">Drag the photo until the watch fills the green line, with 12 on top. Then set the sliders.</p>
        <svg viewBox="-2 -2 4 4" tabIndex={0} role="application" aria-label="Photo. Move it with the arrow keys." className="mt-4 block aspect-square w-full cursor-grab touch-none bg-navy-deep active:cursor-grabbing"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = { x: e.clientX, y: e.clientY }; }} onPointerMove={drag} onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}
          onKeyDown={(e) => { const s = step[e.key]; if (s) { e.preventDefault(); setM(moveMark(m, ...s)); } }}>
          <TurnedPhoto src={src} m={m} />
          <Outline square={smart && !m.round} band={m.band} reach={2} fill="none" stroke="#3dff7c" strokeWidth=".025" />
          <path d="M-.1 0H.1M0-.1V.1" stroke="#3dff7c" strokeWidth=".025" />
        </svg>
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-1">
          {SLIDERS.map(([k, label, by]) => (
            <label key={k} className="block text-sm">{label}
              <input type="range" min={k === "r" ? 0.05 : MARK_LIMITS[k][0]} max={k === "r" ? 0.6 : MARK_LIMITS[k][1]} step={by} value={m[k]} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} onChange={(e) => setM({ ...m, [k]: Number(e.target.value) })} className="h-11 w-full accent-navy" /></label>
          ))}
        </div>
        {smart && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-navy" checked={!!m.round} onChange={(e) => setM({ ...m, round: e.target.checked || undefined })} /> Round watch</label>}
        <p className="text-sm text-navy-soft">If the strap is not straight in the photo, move Strap width to 0. The shop then draws the strap in the chosen colour.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {saved && <button type="button" className="mr-auto min-h-11 text-danger underline underline-offset-4" onClick={() => { setSaved(undefined); dialog.current?.close(); }}>Do not use</button>}
          <button type="button" className="btn-line px-5" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className="btn-navy px-6" onClick={() => { setSaved(m); dialog.current?.close(); }}>Use this</button>
        </div>
      </dialog>
    </div>
  );
}
