"use client";
/**
 * "Ana's gallery" on a person's card: what they saved from the web and shared with their people
 * (synced from their own profile; see @mgl/core gallery.ts). A CSS-columns board, like the app's.
 * Saving to a gallery happens in the app for now.
 */
import { formatPickPrice, pickGradient, pickShopUrl, type GiftPick, type Person } from "@mgl/core";
import { ImageIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { giftAffiliate } from "@/lib/gifts";

export function PersonGallery({ person: p }: { person: Person }) {
  const t = useTranslations("gallery");
  const locale = useLocale();
  if (!p.gallery?.length) return null;
  const first = p.name.split(" ")[0] ?? p.name;
  return (
    <section>
      <h3 className="flex items-center gap-2 font-display text-xl text-ink">
        <ImageIcon className="h-5 w-5 text-rose" aria-hidden /> {t("theirs", { name: first })}
      </h3>
      <p className="mt-1 text-sm text-ink-soft">{t("theirsBody")}</p>
      <div className="mt-3 columns-2 gap-3 sm:columns-3">
        {p.gallery.map((item) => {
          const [from, to] = pickGradient(item.id);
          const price = item.price === undefined ? null : formatPickPrice({ price: item.price, currency: item.currency } as GiftPick, locale);
          return (
            <a
              key={item.id}
              href={pickShopUrl(item.url, giftAffiliate)}
              target="_blank"
              rel="noreferrer noopener sponsored"
              className="clay-control mb-3 block break-inside-avoid overflow-hidden rounded-2xl p-1.5 transition hover:-translate-y-0.5"
            >
              <div className="relative overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${to}, ${from})` }}>
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- any shop's image host; next/image needs each one listed
                  <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="block w-full object-cover" />
                ) : (
                  <div className="flex aspect-[1.1] items-center justify-center font-display text-6xl text-white/30">{(item.site ?? item.title).slice(0, 1)}</div>
                )}
                {price && <span className="absolute right-2 top-2 rounded-full bg-surface px-2 py-0.5 text-xs font-black text-ink shadow">{price}</span>}
              </div>
              <div className="px-1.5 pb-1 pt-2">
                {item.site && <p className="truncate text-[11px] font-black uppercase tracking-wide text-plum">{item.site}</p>}
                <p className="line-clamp-3 text-sm font-bold text-ink">{item.title}</p>
                {item.note && <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">“{item.note}”</p>}
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
