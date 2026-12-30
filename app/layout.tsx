import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import { STORE_NAME } from "@/lib/shared";
import "./globals.css";

const head = Bodoni_Moda({ subsets: ["latin"], axes: ["opsz"], variable: "--font-head" });
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL!),
  title: { default: `${STORE_NAME}: watches with cash on delivery in Pakistan`, template: `%s | ${STORE_NAME}` },
  description: "Men's, women's, smart and sports watches, delivered across Pakistan. Choose online and pay at your door.",
};
export const viewport: Viewport = { themeColor: "#0c0c0d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
