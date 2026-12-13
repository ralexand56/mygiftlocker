/** Picks for the app: the owner's showcased products (read-only here; edited on the website). */
import { cleanPickTags, sortPicks, type GiftPick } from "@mgl/core";
import { api } from "./client";

export async function listPicks(): Promise<GiftPick[]> {
  const { data } = await api().models.Pick.list({ limit: 200, authMode: "apiKey" });
  return sortPicks(
    data
      .filter((r) => r.active !== false)
      .map((r) => ({
        id: r.id,
        title: r.title,
        brand: r.brand ?? undefined,
        price: r.price ?? undefined,
        currency: r.currency ?? undefined,
        url: r.url,
        image: r.image ?? undefined,
        note: r.note ?? undefined,
        tags: cleanPickTags(r.tags?.filter(Boolean) ?? []),
        badge: r.badge ?? undefined,
        featured: !!r.featured,
        sortOrder: r.sortOrder ?? undefined,
        active: true,
      })),
  );
}

/** A displayable URL for a pick's image: https URLs as they are, uploads as a signed URL. */
export async function pickImageUrl(image: string | undefined): Promise<string | undefined> {
  if (!image) return undefined;
  if (/^https:\/\//.test(image)) return image;
  const { getUrl } = await import("aws-amplify/storage");
  const { url } = await getUrl({ path: image, options: { expiresIn: 3600 } });
  return url.toString();
}

/** The owner's own name for the section, or undefined for the translated default. */
export async function getPicksName(): Promise<string | undefined> {
  const { data } = await api().models.SiteSetting.get({ id: "picksName" }, { authMode: "apiKey" });
  return data?.value?.trim() || undefined;
}
