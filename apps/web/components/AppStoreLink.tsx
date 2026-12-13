import { useLocale, useTranslations } from "next-intl";
import { APP_STORE_URL } from "@/lib/site";

/** Apple's official badge in each of our languages (served by Apple's marketing toolbox; never redraw or translate it). */
const BADGE_LOCALE: Record<string, string> = { en: "en-us", es: "es-es", fr: "fr-fr", pt: "pt-br", ru: "ru-ru" };

/** "Download on the App Store": Apple's official badge, linking to My Gift Lockers. */
export function AppStoreLink({ className = "" }: { className?: string }) {
  const t = useTranslations("appStore");
  const badge = BADGE_LOCALE[useLocale()] ?? "en-us";
  return (
    <a href={APP_STORE_URL} target="_blank" rel="noopener" className={`inline-block transition hover:opacity-85 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Apple's hosted SVG badge */}
      <img
        src={`https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/${badge}`}
        alt={t("alt")}
        height={48}
        className="h-12 w-auto"
      />
    </a>
  );
}
