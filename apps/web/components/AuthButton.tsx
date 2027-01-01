"use client";

import { ProfilePhoto } from "@/components/ProfilePhoto";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { backendEnabled } from "@/lib/amplify";
import { signOut, useUser } from "@/lib/auth";
import { isPicksAdmin } from "@/lib/picks";

const pill = "whitespace-nowrap rounded-full clay-control px-3 py-2 text-sm sm:px-4 sm:text-[15px] text-ink";

/** "Sign in" when signed out; the user's first name and "Sign out" when signed in (plus "Admin" for admins). */
export function AuthButton() {
  const user = useUser();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const t = useTranslations("common");
  const [admin, setAdmin] = useState(false);
  const sub = user?.sub;

  // Only real admins (Cognito group "admins"); demo mode has no accounts, so no link there.
  useEffect(() => {
    if (!backendEnabled || !sub) return setAdmin(false);
    let live = true;
    void isPicksAdmin().then((ok) => live && setAdmin(ok));
    return () => {
      live = false;
    };
  }, [sub]);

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
      {admin && (
        <Link href="/admin/picks" className={pill}>
          Admin
        </Link>
      )}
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
