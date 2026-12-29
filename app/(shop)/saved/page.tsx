import type { Metadata } from "next";
import { SavedWatches } from "@/components/saved-watches";

export const metadata: Metadata = { title: "Saved watches", robots: { index: false } };
export default function SavedPage() {
  return <div className="pt-32 pb-24 sm:pt-36"><h1 className="mb-8 px-5 text-4xl sm:px-8 sm:text-5xl lg:px-12">Saved watches</h1><SavedWatches /></div>;
}
