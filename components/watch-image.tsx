import Image from "next/image";

export function WatchImage({ src, alt, sizes, className = "", priority }: { src?: string | null; alt: string; sizes: string; className?: string; priority?: boolean }) {
  if (!src) return <span className="absolute inset-0 grid place-items-center bg-mist text-sm text-navy-soft">No photo yet</span>;
  return <Image src={src} alt={alt} fill quality={88} sizes={sizes} preload={priority} className={`object-cover ${className}`} />;
}
