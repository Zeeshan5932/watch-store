import { STORE_NAME } from "@/lib/shared";

/** The first word large, the rest small below it. */
export function Logo({ className = "" }: { className?: string }) {
  const [first, ...rest] = STORE_NAME.split(" ");
  return (
    <span className={`inline-flex flex-col items-center font-display leading-none ${className}`}>
      <span className="font-semibold tracking-tight">{first}</span>{" "}
      {rest.length > 0 && <span className="mt-[.18em] font-sans text-[.42em] font-medium tracking-[.12em]">{rest.join(" ")}</span>}
    </span>
  );
}
