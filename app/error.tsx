"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap grid min-h-[70dvh] content-center justify-items-start gap-5"><h1 className="text-4xl">This page could not load</h1><p className="text-ink-soft">Please try again in a moment.</p><button type="button" onClick={reset} className="btn-gold">Try again</button></main>;
}
