import type { Mark } from "@/lib/wrist";

/** The outline of the watch in half cases: a circle or a rounded square, and the strap when the photo shows it straight. */
export function Outline({ square, band, reach, ...rest }: { square: boolean; band: number; reach: number } & React.SVGProps<SVGPathElement & SVGCircleElement & SVGRectElement>) {
  const b = band, wide = b * 1.15, end = Math.max(reach, 1), taper = Math.min(1.6, end), bow = end + 0.05;
  return (
    <>
      {square ? <rect x="-.86" y="-1" width="1.72" height="2" rx=".36" {...rest} /> : <circle r="1" {...rest} />}
      {b > 0 && <path d={`M${-wide} -.9L${-b} ${-taper}V${-end}Q0 ${-bow} ${b} ${-end}V${-taper}L${wide} -.9V.9L${b} ${taper}V${end}Q0 ${bow} ${-b} ${end}V${taper}L${-wide} .9Z`} {...rest} />}
    </>
  );
}
/** The photo, turned and sized so that the watch fills the outline. */
export const TurnedPhoto = ({ src, m }: { src: string; m: Mark }) => (
  <g transform={`scale(1 ${m.tall}) rotate(${m.turn}) scale(${1 / m.r / 100}) translate(${-m.x * 100} ${-m.y * 100})`}>
    {/* Much taller than any photo, so its width decides the size and its top stays at 0. */}
    <image href={src} width="100" height="1000" preserveAspectRatio="xMidYMin meet" />
  </g>
);
