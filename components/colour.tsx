"use client";
import { createContext, useContext, useState } from "react";

const Ctx = createContext<[string, (c: string) => void]>(["", () => {}]);
/** Shares the chosen colour between the photos and the buy buttons on the watch page. */
export function ColourProvider({ first, children }: { first: string; children: React.ReactNode }) {
  return <Ctx value={useState(first)}>{children}</Ctx>;
}
export const useColour = () => useContext(Ctx);
