export function TextPage({ title, sections }: { title: string; sections: [string, React.ReactNode][] }) {
  return (
    <div className="wrap pt-32 pb-24 sm:pt-36">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {sections.map(([h, t]) => <section key={h} className="mt-9 max-w-2xl"><h2 className="text-xl">{h}</h2><p className="mt-2 leading-relaxed text-ink-soft">{t}</p></section>)}
    </div>
  );
}
