import { SOCIAL, type Settings } from "@/lib/shared";

const ICON = {
  instagram: <g fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3.500" y="3.500" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="16.800" cy="7.200" r=".6" fill="currentColor" /></g>,
  facebook: <path fill="currentColor" d="M13.600 21v-7.700h2.600l.4-3h-3V8.400c0-.9.3-1.500 1.500-1.500h1.600V4.200c-.3 0-1.200-.1-2.300-.1-2.300 0-3.900 1.400-3.900 4v2.200H8v3h2.500V21Z" />,
  tiktok: <path fill="currentColor" d="M16.200 3c.3 2.200 1.600 3.600 3.800 3.800v2.900c-1.400 0-2.700-.4-3.800-1.200v6.200c0 3.600-2.600 6.300-6 6.300-3.300 0-5.700-2.500-5.700-5.500 0-3.500 3-6 6.600-5.400v3.100c-1.900-.5-3.500.7-3.500 2.300 0 1.400 1.100 2.500 2.500 2.500 1.700 0 2.900-1.200 2.900-3.300V3Z" />,
};
/** Links to the shop's own pages. Shows only the ones saved in admin settings. */
export function SocialLinks({ s, className = "" }: { s: Settings; className?: string }) {
  const list = SOCIAL.filter((k) => s[k.id]);
  if (!list.length) return null;
  return (
    <ul className={`flex flex-wrap gap-3 ${className}`}>
      {list.map(({ id, label }) => <li key={id}><a href={s[id]} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded border border-edge px-3.5 transition-colors hover:border-gold hover:text-gold-light"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>{ICON[id]}</svg>{label}</a></li>)}
    </ul>
  );
}
