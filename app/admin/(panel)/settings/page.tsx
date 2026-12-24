import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/products";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  await requireAdmin();
  return <><h1 className="mb-8 text-3xl">Settings</h1><SettingsForm s={await getSettings()} /></>;
}
