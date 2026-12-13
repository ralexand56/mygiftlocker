"use client";

import { AnimatePresence, motion } from "motion/react";
import { Link2, X } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { declineConnectRequest, listConnectRequests, type ConnectRequest } from "@/lib/connections";
import { useAsync } from "@/lib/exchanges";

/** "Ana wants to connect": requests sent to my email address, at the top of the locker. */
export function ConnectRequests() {
  const t = useTranslations("connectRequests");
  const { data } = useAsync(listConnectRequests, []);
  const [gone, setGone] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const shown = (data ?? []).filter((r) => !gone.includes(r.id));

  const decline = async (r: ConnectRequest) => {
    setBusy(r.id);
    try {
      await declineConnectRequest(r.id);
      setGone((g) => [...g, r.id]);
    } finally {
      setBusy(null);
    }
  };

  if (!shown.length) return null;
  return (
    <section aria-label={t("title")} className="mb-6 grid gap-3">
      <AnimatePresence initial={false}>
        {shown.map((r) => {
          const first = r.fromName.split(" ")[0]!;
          return (
            <motion.div
              key={r.id}
              layout
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-r from-blush/80 via-white/80 to-sky/70 p-4 shadow-soft ring-1 ring-white sm:p-5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-soft">
                <Link2 className="h-6 w-6 text-plum" />
              </span>
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-bold">{t("wants", { name: r.fromName })}</p>
                <p className="text-sm text-ink-soft">{r.twoWay ? t("bodyTwoWay", { name: first }) : t("body", { name: first })}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button href={`/connect/${r.id}`}>{t("review")}</Button>
                <button
                  onClick={() => decline(r)}
                  disabled={busy === r.id}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-ink-soft hover:text-ink disabled:opacity-50"
                >
                  <X className="h-4 w-4" /> {t("decline")}
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>
  );
}
