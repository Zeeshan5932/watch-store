/** A plain table of numbers for the admin. The first column is text, the others are numbers on the right. It scrolls sideways on phones. */
export function DataTable({ label, head, rows, empty }: { label: string; head: string[]; rows: React.ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="py-4 text-ink-soft">{empty}</p>;
  return (
    <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-left">
        <thead className="border-b border-edge text-sm text-ink-soft"><tr>{head.map((h, i) => <th key={h} scope="col" className={`py-2.5 font-medium whitespace-nowrap ${i ? "pl-5 text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, n) => <tr key={n} className="border-b border-line hover:bg-mist">{r.map((c, i) => (i ? <td key={i} className="py-3 pl-5 text-right whitespace-nowrap tabular-nums">{c}</td> : <th key={i} scope="row" className="py-3 font-normal">{c}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
