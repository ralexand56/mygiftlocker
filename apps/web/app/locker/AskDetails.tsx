"use client";

import { askMessage, askSections, lacksDetails, newId, smsHref, type Person } from "@mgl/core";
import { Copy, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useUser } from "@/lib/auth";
import { useTr } from "@/lib/i18n";
import { createInvite } from "@/lib/invites";

/**
 * On a card without sizes or wishes: a link the person fills in without an account, and their
 * answers land on this card. The owner sends the message themselves.
 */
export function AskDetails({ person: p }: { person: Person }) {
  const user = useUser();
  const t = useTranslations("askDetails");
  const tc = useTranslations("locker.connect");
  const tb = useTranslations("inviteBuilder");
  const tr = useTr();
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!user || !lacksDetails(p)) return null;
  const first = p.name.split(" ")[0]!;

  const ask = async () => {
    setBusy(true);
    setNote(null);
    try {
      const id = await createInvite({ v: 1, id: newId("inv_"), from: { name: user.name }, to: { name: p.name }, ask: askSections(p), createdAt: new Date().toISOString() }, user.sub, p.id);
      setLink(`${window.location.origin}/join/${id}`);
    } catch {
      setNote(t("failed"));
    } finally {
      setBusy(false);
    }
  };

  const message = link ? askMessage(p.name, link, tr) : "";
  const chip = "inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 font-bold ring-1 ring-lavender/60";
  return (
    <div className="relative mt-4 rounded-2xl bg-white/80 px-4 py-3 text-sm shadow-soft">
      <p className="font-bold">{link ? t("sendTo", { name: first }) : t("title", { name: first })}</p>
      <p className="text-xs text-ink-soft">{t("body")}</p>
      {link ? (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <a href={smsHref(message)} className={chip}>
            <MessageCircle className="h-3.5 w-3.5" /> {tc("text")}
          </a>
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className={chip}>
            <Send className="h-3.5 w-3.5" /> WhatsApp
          </a>
          <a href={`mailto:?subject=${encodeURIComponent(tr("core.share.inviteSubject", { from: user.name }))}&body=${encodeURIComponent(message)}`} className={chip}>
            <Mail className="h-3.5 w-3.5" /> {tb("email")}
          </a>
          <button onClick={() => navigator.clipboard?.writeText(link).then(() => setNote(tc("copied")))} className={chip}>
            <Copy className="h-3.5 w-3.5" /> {tc("copy")}
          </button>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button onClick={() => navigator.share({ text: message }).catch(() => {})} className={chip}>
              <Share2 className="h-3.5 w-3.5" /> {tc("share")}
            </button>
          )}
        </div>
      ) : (
        <button onClick={ask} disabled={busy} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 font-bold text-white disabled:opacity-50">
          <Send className="h-3.5 w-3.5" /> {busy ? t("creating") : t("button")}
        </button>
      )}
      {note && <p className="mt-2 text-xs font-bold text-ink-soft">{note}</p>}
    </div>
  );
}
