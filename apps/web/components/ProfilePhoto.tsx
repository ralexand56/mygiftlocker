"use client";

import { avatarPath } from "@mgl/core";
import { LoaderCircle, Pencil, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { authMode, type User } from "@/lib/auth";

const changes = new EventTarget();
const reads = new Map<string, Promise<Blob>>();
function readPhoto(sub: string) {
  const pending = reads.get(sub);
  if (pending) return pending;
  const request = import("aws-amplify/storage").then(async ({ downloadData }) => {
    const { body } = await downloadData({ path: avatarPath }).result;
    return body.blob();
  }).finally(() => reads.delete(sub));
  reads.set(sub, request);
  return request;
}

async function squarePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(512, side);
  try {
    canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("encode")), "image/jpeg", 0.85));
}

export function ProfilePhoto({ user, size = 56, editable = true }: { user: User; size?: number; editable?: boolean }) {
  return <Photo key={user.sub} user={user} size={size} editable={editable && authMode === "amplify"} />;
}

function Photo({ user, size, editable }: { user: User; size: number; editable: boolean }) {
  const t = useTranslations("myProfile");
  const input = useRef<HTMLInputElement>(null);
  const [uri, setUri] = useState(user.picture);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (authMode !== "amplify") return;
    let current = true;
    let url: string | undefined;
    const show = (blob: Blob) => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      setUri(url);
    };
    const changed = (event: Event) => {
      current = false;
      show((event as CustomEvent<Blob>).detail);
    };
    changes.addEventListener(user.sub, changed);
    void readPhoto(user.sub).then(blob => { if (current) show(blob); }).catch(() => {});
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
      changes.removeEventListener(user.sub, changed);
    };
  }, [user.sub]);

  async function upload(file: File) {
    setBusy(true);
    setFailed(false);
    try {
      const { uploadData } = await import("aws-amplify/storage");
      const { getCurrentUser } = await import("aws-amplify/auth");
      const data = await squarePhoto(file);
      if ((await getCurrentUser()).userId !== user.sub) throw new Error("Account changed");
      const task = uploadData({ path: avatarPath, data, options: { contentType: "image/jpeg", cacheControl: "private, no-store" } });
      const timer = setTimeout(() => task.cancel(), 30_000);
      try {
        await task.result;
      } finally {
        clearTimeout(timer);
      }
      changes.dispatchEvent(new CustomEvent(user.sub, { detail: data }));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const face = (
    <span style={{ width: size, height: size }} className="clay-mint relative grid shrink-0 place-items-center overflow-hidden rounded-full">
      <UserRound aria-hidden size={size / 2} />
      {uri && <img alt="" referrerPolicy="no-referrer" src={uri} onError={() => setUri(undefined)} className="absolute inset-0 h-full w-full rounded-full object-cover" />}
    </span>
  );
  if (!editable) return face;
  return (
    <span className="inline-flex shrink-0 flex-col items-start gap-1">
      <button type="button" className="relative rounded-full focus-visible:outline-2 focus-visible:outline-rose" aria-label={t("changePhoto")} title={t("changePhoto")} disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
        {face}
        <span className="clay-primary absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full text-white">
          {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Pencil size={13} />}
        </span>
      </button>
      <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void upload(file);
      }} />
      {failed && <span role="alert" className="max-w-48 text-sm text-red-800">{t("photoError")}</span>}
    </span>
  );
}
