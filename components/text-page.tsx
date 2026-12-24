export function TextPage({ title, sections }: { title: string; sections: [string, React.ReactNode][] }) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-24 sm:pt-36">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {sections.map(([h, t]) => <section key={h} className="mt-9"><h2 className="text-xl">{h}</h2><p className="mt-2 leading-relaxed text-navy-soft">{t}</p></section>)}
    </div>
  );
}
