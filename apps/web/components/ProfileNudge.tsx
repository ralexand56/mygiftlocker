"use client";

import { combinedShares, profileGaps, type ConnectionShares, type Person, type ProfileGap } from "@mgl/core";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useUser } from "@/lib/auth";
import { listSharingWith } from "@/lib/connections";
import { useAsync } from "@/lib/exchanges";

/** Little chips naming what's missing: "Ring size", "Birthday"… */
export function GapChips({ gaps }: { gaps: ProfileGap[] }) {
  const t = useTranslations("profileGaps");
  return (
    <ul className="flex flex-wrap gap-1.5">
      {gaps.map((g) => (
        <li key={g} className="rounded-full bg-white px-3 py-1 text-sm font-bold text-ink shadow-soft">
          {t(`gap.${g}`)}
        </li>
      ))}
    </ul>
  );
}

/** What the people I share with still can't see, and a way to fill it in. Null when nothing's missing. */
export function GapsPanel({ self, shares, title, body, next }: { self: Person | null; shares: ConnectionShares; title: string; body: string; next?: string }) {
  const t = useTranslations("profileGaps");
  const gaps = profileGaps(self, shares);
  if (!gaps.length) return null;
  return (
    <div className="rounded-2xl bg-butter/60 p-4">
      <p className="flex items-center gap-1.5 font-bold">
        <Sparkles className="h-4 w-4 text-plum" /> {title}
      </p>
      <p className="mt-1 mb-3 text-sm text-ink-soft">{body}</p>
      <GapChips gaps={gaps} />
      <a href={`/locker/me${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="mt-3 inline-block rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
        {t("fillIn")}
      </a>
    </div>
  );
}

/** On my own card in the locker: shown once someone gets my updates and my profile has gaps. */
export function ProfileNudge({ self }: { self: Person }) {
  const t = useTranslations("profileGaps");
  const user = useUser();
  const { data: sharing } = useAsync(async () => (user ? listSharingWith(user.sub) : []), [user?.sub]);
  if (!sharing?.length) return null;
  const shares = combinedShares(sharing.map((c) => c.shares));
  const names = sharing.map((c) => c.ownerName.split(" ")[0]!);
  return (
    <div className="mt-4">
      <GapsPanel
        self={self}
        shares={shares}
        title={t("nudgeTitle", { count: sharing.length, name: names[0]! })}
        body={t("nudgeBody")}
      />
    </div>
  );
}
