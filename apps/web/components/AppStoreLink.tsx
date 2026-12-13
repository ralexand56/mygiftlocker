import { Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { APP_STORE_URL } from "@/lib/site";

/** "Get the iPhone app": a link to My Gift Lockers on the App Store. */
export function AppStoreLink({ className = "" }: { className?: string }) {
  const t = useTranslations("appStore");
  return (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener"
      className={`inline-flex items-center gap-2.5 rounded-2xl bg-ink px-4 py-2.5 text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-plum ${className}`}
    >
      <Smartphone className="h-5 w-5 shrink-0" aria-hidden />
      <span className="text-left leading-tight">
        <span className="block text-[11px] font-semibold opacity-80">{t("small")}</span>
        <span className="block text-sm font-bold">{t("big")}</span>
      </span>
    </a>
  );
}
