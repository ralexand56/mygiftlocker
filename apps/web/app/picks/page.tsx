import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { PicksGallery } from "@/components/picks/Picks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("picks");
  return { title: t("pageTitle"), description: t("lede") };
}

export default function PicksPage() {
  return (
    <main className="min-h-dvh bg-[#140e1c]">
      <div className="pastel-wash">
        <SiteHeader />
      </div>
      <PicksGallery />
      <SiteFooter />
    </main>
  );
}
