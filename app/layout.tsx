import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import { STORE_NAME } from "@/lib/shared";
import "./globals.css";

const head = Bodoni_Moda({ subsets: ["latin"], axes: ["opsz"], variable: "--font-head" });
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" });

// Browsers may offer to install the shop before React has started. This keeps the offer for components/install-app.tsx.
const KEEP_INSTALL = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.installEvent=e;dispatchEvent(new Event("install-changed"))});addEventListener("appinstalled",function(){window.installEvent=null;dispatchEvent(new Event("install-changed"))})`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL!),
  title: { default: `${STORE_NAME}: watches with cash on delivery in Pakistan`, template: `%s | ${STORE_NAME}` },
  description: "Men's, women's, smart and sports watches, delivered across Pakistan. Choose online and pay at your door.",
  appleWebApp: { capable: true, title: "Azvora", statusBarStyle: "black" },
};
export const viewport: Viewport = { themeColor: "#0a1a33" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`}>
      <body><script dangerouslySetInnerHTML={{ __html: KEEP_INSTALL }} />{children}</body>
    </html>
  );
}
