import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { PicksAdmin } from "./PicksAdmin";

export const metadata: Metadata = { title: "Manage picks", robots: { index: false } };

export default function PicksAdminPage() {
  return (
    <main className="pastel-wash min-h-dvh">
      <SiteHeader />
      <PicksAdmin />
    </main>
  );
}
