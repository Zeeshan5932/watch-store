import { colorHex } from "@/lib/shared";

/** Round colour buttons. The chosen colour's name is always written out on the watch page. */
export function Swatches({ colors, value, onChange, name, small }: { colors: string[]; value: string; onChange: (c: string) => void; name: string; small?: boolean }) {
  return (
    <div role="group" aria-label={`Colour of ${name}`} className={`flex flex-wrap ${small ? "-ml-1.5" : "gap-1"}`}>
      {colors.map((c) => (
        <button key={c} type="button" aria-label={c} title={c} aria-pressed={value === c} onClick={() => onChange(c)} className={`group/s grid place-items-center ${small ? "size-9" : "size-11"}`}>
          <span className={`grid place-items-center rounded-full border border-transparent group-aria-pressed/s:border-gold ${small ? "size-6" : "size-9"}`}>
            <span className={`rounded-full border border-black/20 ${small ? "size-4" : "size-7"}`} style={{ background: colorHex(c) }} />
          </span>
        </button>
      ))}
    </div>
  );
}
