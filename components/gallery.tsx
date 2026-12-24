"use client";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { photosFor, type Product } from "@/lib/shared";
import { useColour } from "./colour";
import { WatchImage } from "./watch-image";

/** Phones: swipe sideways. Computers: large photos one under the other. Click or tap a photo to zoom. */
export function Gallery({ p }: { p: Pick<Product, "images" | "photo_colors" | "name" | "slug"> }) {
  const { name, slug } = p, [color] = useColour(), box = useRef<HTMLDivElement>(null);
  const photos = photosFor(p, color), list = photos.length ? photos : [""];
  // A new colour starts at its first photo.
  useEffect(() => { box.current?.scrollTo({ left: 0 }); }, [color]);
  return (
    <div ref={box} className="no-bar flex snap-x snap-mandatory gap-1 overflow-x-auto bg-white lg:block lg:space-y-1 lg:overflow-visible">
      {list.map((src, i) => {
        const photo = <Photo src={src} alt={`${name}${color && `, ${color}`}, photo ${i + 1} of ${list.length}`} first={i === 0} single={list.length === 1} />;
        return i === 0 ? <ViewTransition key={i} name={`watch-${slug}`}>{photo}</ViewTransition> : <div key={i} className="contents">{photo}</div>;
      })}
    </div>
  );
}

function Photo({ src, alt, first, single }: { src: string; alt: string; first: boolean; single: boolean }) {
  const [zoom, setZoom] = useState(false);
  const [at, setAt] = useState("50% 50%");
  const point = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <button type="button" aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={zoom} disabled={!src}
      onClick={(e) => { point(e); setZoom(!zoom); }} onPointerMove={(e) => { if (zoom && e.pointerType === "mouse") point(e); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setZoom(false); }}
      className={`relative block aspect-[4/5] shrink-0 snap-center overflow-hidden bg-navy-deep lg:w-full ${single ? "w-full" : "w-[92%]"} ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}>
      <span className="absolute inset-0 transition-transform duration-700 ease-out-soft" style={{ transform: zoom ? "scale(1.9)" : "none", transformOrigin: at }}>
        <WatchImage src={src} alt={alt} sizes={zoom ? "1600px" : "(min-width: 1024px) 58vw, 92vw"} priority={first} />
      </span>
    </button>
  );
}
