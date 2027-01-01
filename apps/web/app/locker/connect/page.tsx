import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { ConnectCode } from "./ConnectCode";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("connectCode"))("title") };
}

export default function ConnectCodePage() {
  return (
    <main className="pastel-wash min-h-dvh">
      <SiteHeader />
      <ConnectCode />
    </main>
  );
}
