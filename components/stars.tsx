export function Stars({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className="relative inline-block text-lg leading-none tracking-wide whitespace-nowrap text-line">
        ★★★★★<span className="absolute inset-y-0 left-0 overflow-hidden text-gold" style={{ width: `${(value / 5) * 100}%` }}>★★★★★</span>
      </span>
      {count !== undefined && <span className="text-sm text-navy-soft">({count})</span>}
    </span>
  );
}
