import type { Metadata } from "next";
import { TrackForm } from "@/components/track-form";
export const metadata: Metadata = { title: "Track order" };
export default function Track() {
  return <div className="mx-auto max-w-3xl px-5 pt-32 pb-24 sm:pt-36"><h1 className="text-4xl sm:text-5xl">Track your order</h1><TrackForm /></div>;
}
