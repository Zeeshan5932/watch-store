import Image from "next/image";
import { STORE_NAME } from "@/lib/shared";

/** The silver logo, cut out of public/logo/original.jpg. It needs a dark background. One line for headers, `full` for the footer. */
export function Logo({ full }: { full?: boolean }) {
  if (full) return <Image src="/logo/full.webp" alt={STORE_NAME} width={860} height={640} sizes="224px" className="h-auto w-56" />;
  return (
    <span className="flex items-center gap-2 lg:gap-3">
      <Image src="/logo/mark.webp" alt={STORE_NAME} width={370} height={240} sizes="72px" loading="eager" className="h-7 w-auto lg:h-11" />
      <Image src="/logo/word.webp" alt="" width={734} height={96} sizes="150px" loading="eager" className="h-3 w-auto lg:h-[1.15rem]" />
    </span>
  );
}
