/** Picks in the app: loaded once per launch (demo picks without a backend). */
import { DEMO_PICKS, pickShopUrl, type GiftPick } from "@mgl/core";
import { getPicksName, listPicks, pickImageUrl } from "@mgl/data";
import { useEffect, useState } from "react";
import { Linking } from "react-native";
import { backendEnabled } from "./amplify";
import { giftAffiliate } from "./store";

let cache: Promise<GiftPick[]> | null = null;
const load = () =>
  (cache ??= (backendEnabled ? listPicks() : Promise.resolve(DEMO_PICKS)).catch(() => {
    cache = null;
    return [];
  }));

/** Active picks, best first; undefined while loading. */
export function usePicks(): GiftPick[] | undefined {
  const [picks, setPicks] = useState<GiftPick[]>();
  useEffect(() => {
    let live = true;
    void load().then((p) => live && setPicks(p));
    return () => {
      live = false;
    };
  }, []);
  return picks;
}

const urls = new Map<string, Promise<string | undefined>>();
export function usePickImage(image: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!image || (!backendEnabled && !/^https:/.test(image))) return;
    let u = urls.get(image);
    if (!u) urls.set(image, (u = pickImageUrl(image).catch(() => undefined)));
    let live = true;
    void u.then((x) => live && setUrl(x));
    return () => {
      live = false;
    };
  }, [image]);
  return url;
}

export const openPick = (p: GiftPick) => Linking.openURL(pickShopUrl(p.url, giftAffiliate)).catch(() => {});

let nameCache: Promise<string | undefined> | null = null;
/** The section's name if the owner set one (same in every language); undefined = translated default. */
export function usePicksName(): string | undefined {
  const [name, setName] = useState<string>();
  useEffect(() => {
    if (!backendEnabled) return;
    nameCache ??= getPicksName().catch(() => undefined);
    let live = true;
    void nameCache.then((n) => live && setName(n));
    return () => {
      live = false;
    };
  }, []);
  return name;
}
