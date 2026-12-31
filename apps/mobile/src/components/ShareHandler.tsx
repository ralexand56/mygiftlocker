/**
 * Links shared to the app from another app's share sheet ("Share → My Gift Lockers" in Safari,
 * Etsy, Instagram…) open the gallery's add form, already filled in. The native side is
 * expo-share-intent (an iOS share extension and an Android "text/*" share target, see app.json);
 * it hands the link over through a `mygiftlocker://dataUrl=…` link, which app/+native-intent.ts
 * keeps the router from treating as a page.
 *
 * Signed out: the link waits here while the locker shows its sign-in screen, then opens.
 */
import { linkFromShare } from "@mgl/core";
import { router } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import { useEffect, useState } from "react";
import type { SharedLink } from "@/components/Gallery";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";

export function ShareHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const user = useUser();
  const [pending, setPending] = useState<SharedLink | null>(null);

  useEffect(() => {
    if (!hasShareIntent) return;
    const url = linkFromShare(shareIntent.webUrl, shareIntent.text);
    if (url) setPending({ url, title: shareIntent.meta?.title?.trim() || undefined });
    resetShareIntent();
  }, [hasShareIntent, shareIntent, resetShareIntent]);

  useEffect(() => {
    if (!pending) return;
    if (backendEnabled && !user) {
      // Not signed in (or still checking): the home screen shows sign-in meanwhile.
      if (user === null) router.navigate("/");
      return;
    }
    setPending(null);
    router.push({ pathname: "/gallery", params: { add: pending.url, ...(pending.title ? { title: pending.title } : {}) } });
  }, [pending, user]);

  return null;
}
