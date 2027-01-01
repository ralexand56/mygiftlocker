"use client";

/**
 * "Connect with me": a QR code for people nearby. Whoever scans it opens /connect/<id>, signs in and
 * connects; each of us gets a card for the other. It works for anyone for OPEN_CONNECT_HOURS.
 * Same as the app's connect-code screen.
 */
import { DEFAULT_SHARES, describeShares } from "@mgl/core";
import { ArrowLeft, Check, Copy, QrCode, Share2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import { QrSvg } from "@/components/QrSvg";
import { useUser } from "@/lib/auth";
import { connectionsEnabled, makeConnectCode } from "@/lib/connections";
import { useAsync } from "@/lib/exchanges";
import { useTr } from "@/lib/i18n";
import { getSelfProfile } from "@/lib/self";
import { useTranslations } from "next-intl";

export function ConnectCode() {
  const t = useTranslations("connectCode");
  const tr = useTr();
  const user = useUser();
  const { data: self, loading } = useAsync(async () => (user ? getSelfProfile(user.sub) : null), [user?.sub]);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const make = useCallback(async () => {
    if (!user || !self) return;
    setError(null);
    setUrl(null);
    try {
      setUrl(await makeConnectCode(user.sub, self.name || user.name));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("failed"));
    }
  }, [user, self, t]);
  useEffect(() => {
    // One code per visit, made once the profile has loaded.
    if (connectionsEnabled && user && self && !url && !error) void make();
  }, [user, self, url, error, make]);

  if (user === null)
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <h1 className="font-display text-4xl font-semibold">{t("title")}</h1>
        <div className="mt-6">
          <Button href="/sign-in?next=/locker/connect">{t("fillIn")}</Button>
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-md px-5 pb-24">
      <a href="/locker" className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {t("close")}
      </a>
      <Card className="flex flex-col items-center gap-3 p-6 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/70">
          <QrCode className="h-6 w-6" />
        </span>
        <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title")}</h1>
        {!connectionsEnabled ? (
          <p className="text-ink-soft">{t("needsBackend")}</p>
        ) : !user || loading ? (
          <p className="text-ink-soft">{t("making")}</p>
        ) : !self ? (
          <>
            <p className="font-bold">{t("needProfileTitle")}</p>
            <p className="text-ink-soft">{t("needProfileBody")}</p>
            <Button href="/locker/me?next=/locker/connect">{t("fillIn")}</Button>
          </>
        ) : (
          <>
            <p className="text-ink-soft">{t("lede")}</p>
            <div className="my-2 grid h-64 w-64 place-items-center rounded-3xl bg-white">
              {url ? <QrSvg value={url} className="h-60 w-60" /> : <p className="text-sm text-ink-soft">{error ? "" : t("making")}</p>}
            </div>
            {error && (
              <>
                <p className="text-sm font-bold text-rose-deep">{error}</p>
                <Button variant="soft" onClick={make}>
                  {t("retry")}
                </Button>
              </>
            )}
            <p className="text-sm text-ink-soft">{t("theySee", { shares: describeShares(DEFAULT_SHARES, tr) })}</p>
            <p className="text-xs text-ink-soft">{t("expires")}</p>
            {url && (
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <Button
                  variant="soft"
                  onClick={() =>
                    navigator.clipboard?.writeText(url).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    })
                  }
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? t("copied") : t("copy")}
                </Button>
                {typeof navigator !== "undefined" && "share" in navigator && (
                  <Button variant="soft" onClick={() => navigator.share({ text: t("message", { link: url }) }).catch(() => {})}>
                    <Share2 className="h-4 w-4" /> {t("share")}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
