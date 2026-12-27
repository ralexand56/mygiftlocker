"use client";

import { avatarPath, lockerAvatarPath, connectionPhoto, type Person } from "@mgl/core";
import { LoaderCircle, Pencil, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "@/lib/amplify";
import { Avatar } from "@/components/ui";
import { authMode, type User } from "@/lib/auth";

const changes = new EventTarget();
const reads = new Map<string, Promise<Blob>>();
function readPhoto(sub: string, cardId?: string) {
  const pending = reads.get(sub);
  if (pending) return pending;
  const request = import("aws-amplify/storage").then(async ({ downloadData }) => {
    const { body } = await downloadData({ path: cardId ? lockerAvatarPath(cardId) : avatarPath }).result;
    return body.blob();
  }).finally(() => reads.delete(sub));
  reads.set(sub, request);
  return request;
}

async function squarePhoto(file: Blob, limit = 512) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(limit, side);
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

const portrait = (id: string, jpeg?: string) => connectionPhoto(async req => api().graphql(req), id, jpeg);

// Reuse the locker session instead of starting a Cognito lookup for each row.
export const LockerViewer = createContext<User | null | undefined>(undefined);

export function LockerAvatar({ person, size, editable = false }: { person: Person; size: number; editable?: boolean }) {
  const user = useContext(LockerViewer);
  const link = person.linked;
  if (!link || person.kind !== "adult" || !user || authMode !== "amplify")
    return <Avatar name={person.name} color={person.color} size={size} />;
  return <Photo key={[user.sub, person.id, link.connectionId, link.ended].join(":")} user={user} person={person} size={size} editable={editable} />;
}

function Photo({ user, size, editable, person }: { user: User; size: number; editable: boolean; person?: Person }) {
  const cardId = person?.id;
  const key = cardId ? user.sub + ":" + cardId : user.sub;
  const link = person?.linked;
  const connection = link && !link.ended ? link.connectionId : undefined;
  const labels = useTranslations("portraits");
  const [shared, setShared] = useState<string>();
  useEffect(() => {
    let live = true;
    if (connection) void portrait(connection).then(uri => { if (live) setShared(uri ?? undefined); }).catch(() => {});
    return () => { live = false; };
  }, [connection]);
  const t = useTranslations("myProfile");
  const input = useRef<HTMLInputElement>(null);
  const [uri, setUri] = useState(person ? undefined : user.picture);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (authMode !== "amplify") return;
    let current = true;
    let url: string | undefined;
    const show = (blob?: Blob) => {
      if (url) URL.revokeObjectURL(url);
      url = blob ? URL.createObjectURL(blob) : undefined;
      setUri(url);
    };
    const changed = (event: Event) => {
      current = false;
      show((event as CustomEvent<Blob>).detail);
    };
    changes.addEventListener(key, changed);
    void readPhoto(key, cardId).then(blob => { if (current) show(blob); }).catch(() => {});
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
      changes.removeEventListener(key, changed);
    };
  }, [key, cardId]);

  async function upload(file: File) {
    setBusy(true);
    setFailed(false);
    try {
      const { uploadData } = await import("aws-amplify/storage");
      const { getCurrentUser } = await import("aws-amplify/auth");
      const data = await squarePhoto(file);
      if ((await getCurrentUser()).userId !== user.sub) throw new Error("Account changed");
      const task = uploadData({ path: cardId ? lockerAvatarPath(cardId) : avatarPath, data, options: { contentType: "image/jpeg", cacheControl: "private, no-store" } });
      const timer = setTimeout(() => task.cancel(), 30_000);
      try {
        await task.result;
      } finally {
        clearTimeout(timer);
      }
      changes.dispatchEvent(new CustomEvent(key, { detail: data }));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function removePrivate() {
    if (!cardId) return;
    setBusy(true);
    setFailed(false);
    try {
      const { remove } = await import("aws-amplify/storage");
      await remove({ path: lockerAvatarPath(cardId) });
      changes.dispatchEvent(new CustomEvent(key, { detail: null }));
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  const image = uri ?? shared;
  const title = person ? labels("private") : t("changePhoto");
  const face = (
    <span style={{ width: size, height: size }} className="clay-mint relative grid shrink-0 place-items-center overflow-hidden rounded-full">
      {person ? <Avatar name={person.name} color={person.color} size={size} /> : <UserRound aria-hidden size={size / 2} />}
      {image && <img alt="" referrerPolicy="no-referrer" src={image} onError={() => uri ? setUri(undefined) : setShared(undefined)} className="absolute inset-0 h-full w-full rounded-full object-cover" />}
    </span>
  );
  if (!editable) return face;
  return (
    <span className="inline-flex shrink-0 flex-col items-center gap-1">
      <button type="button" className="relative rounded-full focus-visible:outline-2 focus-visible:outline-rose" aria-label={title} title={title} disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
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
      {person && <span className="max-w-44 text-center text-xs text-ink-soft">{labels("private")}</span>}
      {person && uri && <button type="button" disabled={busy} className="text-xs underline" onClick={removePrivate}>{labels("remove")}</button>}
      {failed && <span role="alert" className="max-w-48 text-sm text-red-800">{t("photoError")}</span>}
    </span>
  );
}

// Prepare the exact thumbnail shown to the member before sending it.
export async function previewPortrait(user: User) {
  const source = await readPhoto(user.sub).catch(async () => {
    if (!user.picture) return null;
    const response = await fetch(user.picture, { referrerPolicy: "no-referrer" });
    return response.ok ? response.blob() : null;
  });
  if (!source) return null;
  const thumb = await squarePhoto(source, 160);
  return "data:image/jpeg;base64," + btoa(String.fromCharCode(...new Uint8Array(await thumb.arrayBuffer())));
}

export function PhotoSharing({ connectionId, preview }: { connectionId: string; preview?: string | null }) {
  const t = useTranslations("portraits");
  const [shared, setShared] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void portrait(connectionId).then(uri => { if (live) setShared(uri); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [connectionId]);

  async function save(remove: boolean) {
    if (!remove && !preview) return;
    setBusy(true);
    setFailed(false);
    try {
      const jpeg = remove ? "remove" : preview!.split(",")[1]!;
      setShared(await portrait(connectionId, jpeg));
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return (
    <div className="mb-4 space-y-2">
      <p className="font-bold">{t("title")}</p>
      <p className="text-sm text-ink-soft">{t(preview === null ? "upload" : "explain")}</p>
      <div className="flex flex-wrap items-center gap-3">
        {shared && <img alt={t("title")} className="size-10 rounded-full object-cover" src={shared} />}
        {preview && <button type="button" className="clay-control inline-flex items-center gap-2 rounded-full px-4 py-2" disabled={busy || shared === undefined}
          onClick={() => void save(false)}><img alt="" src={preview} className="size-8 rounded-full" />{t(shared ? "update" : "share")}</button>}
        {shared && <button type="button" disabled={busy} className="underline" onClick={() => void save(true)}>{t("stop")}</button>}
      </div>
      {failed && <p role="alert" className="text-sm text-red-800">{t("error")}</p>}
    </div>
  );
}
