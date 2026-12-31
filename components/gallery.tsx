"use client";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { BOX_PHOTO, photosFor, STORE_NAME, type Product } from "@/lib/shared";
import { useColour } from "./colour";
import { WatchImage } from "./watch-image";

/** One photo at a time with small photos under it. Swipe on phones, click a photo to zoom. */
export function Gallery({ p }: { p: Pick<Product, "name" | "slug" | "images" | "photo_colors" | "gift_box"> }) {
  const { name, slug } = p, [color] = useColour(), box = useRef<HTMLDivElement>(null), [at, setAt] = useState(0);
  const photos = photosFor(p, color), list = [...(photos.length ? photos : [""]), ...(p.gift_box ? [BOX_PHOTO] : [])];
  // A new colour starts at its first photo.
  useEffect(() => { box.current?.scrollTo({ left: 0, behavior: "instant" }); }, [color]);
  const show = (i: number) => { const b = box.current; b?.scrollTo({ left: i * b.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); };
  const small = "lit relative isolate size-16 shrink-0 overflow-hidden rounded-lg bg-mist outline-offset-2 aria-[current]:outline-2 aria-[current]:outline-gold sm:size-20";
  return (
    <div>
      <div ref={box} onScroll={(e) => { const b = e.currentTarget; setAt(Math.round(b.scrollLeft / Math.max(1, b.clientWidth))); }} className="no-bar flex snap-x snap-mandatory overflow-x-auto bg-mist lg:rounded-2xl">
        {list.map((src, i) => {
          const photo = <Photo src={src} alt={src === BOX_PHOTO ? `The ${STORE_NAME} gift box` : `${name}${color && `, ${color}`}, photo ${i + 1} of ${list.length}`} first={i === 0} />;
          return i === 0 ? <ViewTransition key={i} name={`watch-${slug}`}>{photo}</ViewTransition> : <div key={i} className="contents">{photo}</div>;
        })}
      </div>
      {list.length > 1 && (
        <div className="no-bar mt-3 flex gap-3 overflow-x-auto p-1 max-lg:px-5 sm:max-lg:px-8">
          {list.map((src, i) => <button key={i} type="button" onClick={() => show(i)} aria-label={src === BOX_PHOTO ? "Gift box" : `Photo ${i + 1}`} aria-current={at === i ? "true" : undefined} className={small}><WatchImage src={src} alt="" sizes="80px" /></button>)}
        </div>
      )}
    </div>
  );
}

function Photo({ src, alt, first }: { src: string; alt: string; first: boolean }) {
  const [zoom, setZoom] = useState(false);
  const [at, setAt] = useState("50% 50%");
  const point = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <button type="button" aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={zoom} disabled={!src}
      onClick={(e) => { point(e); setZoom(!zoom); }} onPointerMove={(e) => { if (zoom && e.pointerType === "mouse") point(e); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setZoom(false); }}
      className={`lit relative isolate block aspect-square w-full shrink-0 snap-center overflow-hidden bg-mist ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}>
      <span className="absolute inset-0 transition-transform duration-700 ease-out-soft" style={{ transform: zoom ? "scale(2)" : "none", transformOrigin: at }}>
        <WatchImage src={src} alt={alt} sizes={zoom ? "1200px" : "(min-width: 1024px) 540px, 100vw"} priority={first} className="object-[50%_60%]" />
      </span>
    </button>
  );
}
