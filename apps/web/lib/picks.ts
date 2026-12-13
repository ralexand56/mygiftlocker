"use client";

/**
 * Picks: products the site owner showcases (see @mgl/core picks.ts). Anyone can read them;
 * only members of the "admins" Cognito group can add, edit or remove them (/admin/picks).
 * Demo mode (no backend) shows DEMO_PICKS.
 */
import { DEMO_PICKS, cleanPick, cleanPickTags, newId, pickShopUrl, sortPicks, type GiftPick } from "@mgl/core";
import { useEffect, useState } from "react";
import { api, backendEnabled } from "./amplify";
import { giftAffiliate } from "./gifts";

type Row = {
  id: string;
  title: string;
  brand?: string | null;
  price?: number | null;
  currency?: string | null;
  url: string;
  image?: string | null;
  note?: string | null;
  tags?: (string | null)[] | null;
  badge?: string | null;
  featured?: boolean | null;
  sortOrder?: number | null;
  active?: boolean | null;
};

const fromRow = (r: Row): GiftPick => ({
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
  active: r.active !== false,
});

async function fetchAll(authMode: "apiKey" | "userPool"): Promise<GiftPick[]> {
  const out: GiftPick[] = [];
  let nextToken: string | null | undefined;
  do {
    const { data, nextToken: next } = await api().models.Pick.list({ limit: 200, nextToken, authMode });
    out.push(...data.map((r) => fromRow(r as Row)));
    nextToken = next;
  } while (nextToken && out.length < 1000);
  return sortPicks(out);
}

let cache: Promise<GiftPick[]> | null = null;

/** Active picks, best first. Cached for the page's lifetime; call refreshPicks() after editing. */
export function listPicks(): Promise<GiftPick[]> {
  cache ??= (backendEnabled ? fetchAll("apiKey") : Promise.resolve(DEMO_PICKS))
    .then((all) => sortPicks(all.filter((p) => p.active)))
    .catch(() => {
      cache = null;
      return [];
    });
  return cache;
}

export function refreshPicks() {
  cache = null;
}

/** Active picks for components. undefined while loading. */
export function usePicks(): GiftPick[] | undefined {
  const [picks, setPicks] = useState<GiftPick[]>();
  useEffect(() => {
    let live = true;
    void listPicks().then((p) => live && setPicks(p));
    return () => {
      live = false;
    };
  }, []);
  return picks;
}

/** Where "Shop" goes: the product page with the site's affiliate tags. */
export const shopUrl = (p: GiftPick) => pickShopUrl(p.url, giftAffiliate);

// ---- images -----------------------------------------------------------------

const urls = new Map<string, Promise<string | undefined>>();

/** A displayable URL for a pick's image: https URLs as they are, uploads as a signed URL. */
export function pickImageUrl(image: string | undefined): Promise<string | undefined> {
  if (!image) return Promise.resolve(undefined);
  if (/^https:\/\//.test(image)) return Promise.resolve(image);
  if (!backendEnabled) return Promise.resolve(undefined);
  let u = urls.get(image);
  if (!u) {
    u = import("aws-amplify/storage")
      .then(({ getUrl }) => getUrl({ path: image, options: { expiresIn: 3600 } }))
      .then(({ url }) => url.toString())
      .catch(() => undefined);
    urls.set(image, u);
  }
  return u;
}

export function usePickImage(image: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let live = true;
    void pickImageUrl(image).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [image]);
  return url;
}

// ---- admin ------------------------------------------------------------------

/** True when the signed-in user is in the "admins" group. */
export async function isPicksAdmin(): Promise<boolean> {
  if (!backendEnabled) return true; // demo mode: try the editor locally (nothing is saved)
  try {
    const { fetchAuthSession } = await import("aws-amplify/auth");
    const groups = (await fetchAuthSession()).tokens?.accessToken.payload["cognito:groups"];
    return Array.isArray(groups) && groups.includes("admins");
  } catch {
    return false;
  }
}

/** Every pick, hidden ones included (admins). */
export async function listAllPicks(): Promise<GiftPick[]> {
  return backendEnabled ? fetchAll("userPool") : DEMO_PICKS;
}

export async function savePick(id: string | undefined, input: Partial<GiftPick>): Promise<GiftPick> {
  const clean = cleanPick(input);
  if (!clean) throw new Error("A pick needs a title and a valid link.");
  refreshPicks();
  if (!backendEnabled) return { ...clean, id: id ?? newId("pick_") };
  const fields = {
    ...clean,
    brand: clean.brand ?? null,
    price: clean.price ?? null,
    currency: clean.currency ?? null,
    image: clean.image ?? null,
    note: clean.note ?? null,
    badge: clean.badge ?? null,
    sortOrder: clean.sortOrder ?? null,
  };
  const { data, errors } = id ? await api().models.Pick.update({ id, ...fields }) : await api().models.Pick.create(fields);
  if (!data) throw new Error(errors?.[0]?.message ?? "Couldn't save the pick.");
  return fromRow(data as Row);
}

export async function deletePick(p: GiftPick): Promise<void> {
  refreshPicks();
  if (!backendEnabled) return;
  const { errors } = await api().models.Pick.delete({ id: p.id });
  if (errors?.length) throw new Error(errors[0]!.message);
  if (p.image?.startsWith("picks/")) {
    const { remove } = await import("aws-amplify/storage");
    await remove({ path: p.image }).catch(() => {});
  }
}

/** Uploads a product photo (shrunk to 1600px, JPEG) and returns its storage path. */
export async function uploadPickImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read that image."))), "image/jpeg", 0.86));
  if (!backendEnabled) return URL.createObjectURL(blob);
  const { uploadData } = await import("aws-amplify/storage");
  const { path } = await uploadData({ path: `picks/${newId("img_")}.jpg`, data: blob, options: { contentType: "image/jpeg" } }).result;
  return path;
}

// ---- the section's name ---------------------------------------------------------

const NAME_ID = "picksName";
let nameCache: Promise<string | undefined> | null = null;

/** The owner's own name for the section ("Holiday Edit"), same in every language; undefined = the translated default. */
export function loadPicksName(): Promise<string | undefined> {
  nameCache ??= backendEnabled
    ? api()
        .models.SiteSetting.get({ id: NAME_ID }, { authMode: "apiKey" })
        .then(({ data }) => data?.value?.trim() || undefined)
        .catch(() => undefined)
    : Promise.resolve(typeof localStorage === "undefined" ? undefined : localStorage.getItem("mgl:picksName") || undefined);
  return nameCache;
}

export function usePicksName(): string | undefined {
  const [name, setName] = useState<string>();
  useEffect(() => {
    let live = true;
    void loadPicksName().then((n) => live && setName(n));
    return () => {
      live = false;
    };
  }, []);
  return name;
}

/** Admins: set the section's name; empty goes back to the translated default. */
export async function savePicksName(name: string): Promise<void> {
  const value = name.trim().slice(0, 40);
  nameCache = Promise.resolve(value || undefined);
  if (!backendEnabled) {
    localStorage.setItem("mgl:picksName", value);
    return;
  }
  const { data: existing } = await api().models.SiteSetting.get({ id: NAME_ID });
  const { errors } = existing ? await api().models.SiteSetting.update({ id: NAME_ID, value }) : await api().models.SiteSetting.create({ id: NAME_ID, value });
  if (errors?.length) throw new Error(errors[0]!.message);
}
