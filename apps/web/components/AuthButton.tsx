"use client";

import { ProfilePhoto } from "@/components/ProfilePhoto";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { signOut, useUser } from "@/lib/auth";

const pill = "whitespace-nowrap rounded-full clay-control px-3 py-2 text-sm sm:px-4 sm:text-[15px] text-ink";

/** "Sign in" when signed out; the user's first name and "Sign out" when signed in. */
export function AuthButton() {
  const user = useUser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const t = useTranslations("common");

  if (!user)
    return (
      <Link href="/sign-in" className={pill}>
        {t("signIn")}
      </Link>
    );

  return (
    <span className="flex items-center gap-1">
      <Link href="/locker/me" aria-label={t("account")} className="hidden rounded-full md:block">
        <ProfilePhoto user={user} size={32} editable={false} />
      </Link>
      <span className="hidden max-w-[12rem] truncate px-2 text-ink md:block" title={user.email}>
        {user.hasName ? user.name.split(" ")[0] : t("account")}
      </span>
      <button
        type="button"
        disabled={busy}
        className={`${pill} disabled:opacity-50`}
        onClick={async () => {
          setBusy(true);
          try {
            await signOut();
          } finally {
            setBusy(false);
            router.push("/");
            router.refresh();
          }
        }}
      >
        {t("signOut")}
      </button>
    </span>
  );
}
