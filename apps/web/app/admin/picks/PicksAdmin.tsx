"use client";

/**
 * The owner's editor for Picks (admins group only). English only: it's not shown to visitors.
 * Paste a product link, add a photo, price, a short note and tags; the live preview is the card
 * visitors see. Affiliate tags are added when the link is shown, not stored.
 */
import { cleanPickTags, type GiftPick } from "@mgl/core";
import { Eye, EyeOff, ImagePlus, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Card, Field, Input, Textarea, inputCls } from "@/components/ui";
import { PickCard } from "@/components/picks/Picks";
import { useUser } from "@/lib/auth";
import { deletePick, isPicksAdmin, listAllPicks, loadPicksName, savePick, savePicksName, uploadPickImage } from "@/lib/picks";

type Draft = Omit<Partial<GiftPick>, "tags"> & { tags: string; priceText: string };

const empty: Draft = { title: "", url: "", brand: "", priceText: "", currency: "USD", image: "", note: "", tags: "", badge: "", featured: false, active: true };
const toDraft = (p: GiftPick): Draft => ({ ...p, tags: p.tags.join(", "), priceText: p.price === undefined ? "" : String(p.price) });
const fromDraft = (d: Draft): Partial<GiftPick> => ({
  ...d,
  price: d.priceText.trim() ? Number(d.priceText.replace(/[^0-9.]/g, "")) : undefined,
  tags: cleanPickTags(d.tags),
  image: d.image || undefined,
});

export function PicksAdmin() {
  const user = useUser();
  const [admin, setAdmin] = useState<boolean>();
  const [picks, setPicks] = useState<GiftPick[]>([]);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user === undefined) return;
    void isPicksAdmin().then(async (ok) => {
      setAdmin(ok);
      if (ok) setPicks(await listAllPicks());
    });
  }, [user]);

  if (user === undefined || admin === undefined) return <p className="py-24 text-center text-ink-soft">Loading…</p>;
  if (user === null)
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <h1 className="font-display text-3xl font-semibold">Manage picks</h1>
        <p className="mt-2 text-ink-soft">Sign in with the site owner's account.</p>
        <Button href="/sign-in?next=/admin/picks" className="mt-5">
          Sign in
        </Button>
      </Card>
    );
  if (!admin)
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <h1 className="font-display text-3xl font-semibold">Owners only</h1>
        <p className="mt-2 text-ink-soft">This account isn't in the “admins” group. If you just got added, sign out and back in.</p>
      </Card>
    );

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const startEdit = (p?: GiftPick) => {
    setDraft(p ? toDraft(p) : empty);
    setEditing(p?.id ?? "new");
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = async (d = draft, id = editing === "new" ? undefined : (editing ?? undefined)) => {
    setBusy(true);
    setError(null);
    try {
      const saved = await savePick(id, fromDraft(d));
      setPicks((all) => (id ? all.map((p) => (p.id === id ? saved : p)) : [saved, ...all]));
      setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  };
  const toggle = (p: GiftPick, k: "active" | "featured") => save(toDraft({ ...p, [k]: !p[k] }), p.id);
  const remove = async (p: GiftPick) => {
    if (!window.confirm(`Delete “${p.title}”? This can't be undone.`)) return;
    await deletePick(p);
    setPicks((all) => all.filter((x) => x.id !== p.id));
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      set("image", await uploadPickImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };
  const preview: GiftPick = { id: draft.id ?? "preview", ...fromDraft(draft), title: draft.title || "Product name", url: draft.url || "#", tags: cleanPickTags(draft.tags), active: true };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <div className="mt-6 mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-semibold">Manage picks</h1>
          <p className="text-ink-soft">
            {picks.filter((p) => p.active).length} showing · {picks.length} total ·{" "}
            <a href="/picks" className="font-bold text-plum underline">
              View /picks
            </a>
          </p>
        </div>
        {!editing && (
          <Button onClick={() => startEdit()}>
            <Plus className="h-4 w-4" /> Add a pick
          </Button>
        )}
      </div>

      <SectionName />

      {editing && (
        <Card className="mb-8 grid gap-6 p-6 md:grid-cols-[1fr_auto]">
          <div className="grid gap-3">
            <Field label="Product link" hint="The product page (Amazon links get your Associates tag automatically).">
              <Input value={draft.url} onChange={(e) => set("url", e.target.value)} placeholder="https://www.amazon.com/dp/…" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title">
                <Input value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={120} />
              </Field>
              <Field label="Brand">
                <Input value={draft.brand ?? ""} onChange={(e) => set("brand", e.target.value)} maxLength={60} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Price">
                <Input value={draft.priceText} onChange={(e) => set("priceText", e.target.value)} inputMode="decimal" placeholder="49.99" />
              </Field>
              <Field label="Currency">
                <select value={draft.currency ?? "USD"} onChange={(e) => set("currency", e.target.value)} className={inputCls}>
                  {["USD", "EUR", "GBP", "CAD", "BRL", "MXN"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Ribbon">
                <Input value={draft.badge ?? ""} onChange={(e) => set("badge", e.target.value)} maxLength={30} placeholder="Ships by Dec 20" />
              </Field>
            </div>
            <Field label="Photo" hint="Use your own photo or one you're allowed to use. Amazon's product photos can't be copied.">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 font-bold ring-1 ring-lavender/60">
                  <ImagePlus className="h-4 w-4" /> Upload
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                </label>
                <Input className={`${inputCls} flex-1`} value={draft.image ?? ""} onChange={(e) => set("image", e.target.value)} placeholder="…or an https image URL" />
              </div>
            </Field>
            <Field label="Why you love it" hint="Shown on the card in quotes. One or two sentences.">
              <Textarea value={draft.note ?? ""} onChange={(e) => set("note", e.target.value)} maxLength={400} rows={3} />
            </Field>
            <Field label="Tags" hint="Comma separated. Matched against people's favorites for “Picks for …” (coffee, garden, for her, under 50…).">
              <Input value={draft.tags} onChange={(e) => set("tags", e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-4 text-sm font-bold">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={!!draft.featured} onChange={(e) => set("featured", e.target.checked)} className="h-4 w-4 accent-plum" /> Featured (in the
                peek bar and first on /picks)
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={draft.active !== false} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 accent-plum" /> Showing
              </label>
              <label className="inline-flex items-center gap-2">
                Order
                <input
                  type="number"
                  value={draft.sortOrder ?? ""}
                  onChange={(e) => set("sortOrder", e.target.value === "" ? undefined : Number(e.target.value))}
                  className="w-20 rounded-xl bg-cream px-2 py-1 ring-1 ring-lavender/60"
                />
              </label>
            </div>
            {error && <p className="text-sm font-bold text-rose-deep">{error}</p>}
            <div className="flex gap-2">
              <Button onClick={() => save()} disabled={busy || !draft.title?.trim() || !draft.url?.trim()}>
                {busy ? "Saving…" : "Save pick"}
              </Button>
              <Button variant="soft" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
          <div className="justify-self-center">
            <p className="mb-2 text-center text-xs font-bold text-ink-soft">Preview</p>
            <PickCard pick={preview} />
          </div>
        </Card>
      )}

      <ul className="grid gap-3">
        {picks.map((p) => (
          <li key={p.id} className={`flex flex-wrap items-center gap-3 rounded-2xl bg-white/80 p-3 shadow-soft ${p.active ? "" : "opacity-60"}`}>
            <div className="min-w-0 flex-1 basis-60">
              <p className="truncate font-bold">
                {p.featured && <Star className="mr-1 inline h-4 w-4 fill-butter text-ink" />}
                {p.title} {p.brand && <span className="font-normal text-ink-soft">· {p.brand}</span>}
              </p>
              <p className="truncate text-sm text-ink-soft">
                {p.price !== undefined && `${p.currency ?? "USD"} ${p.price} · `}
                {p.tags.join(", ") || "no tags"}
              </p>
            </div>
            <button onClick={() => toggle(p, "featured")} title={p.featured ? "Unfeature" : "Feature"} className="rounded-full p-2 hover:bg-cream">
              <Star className={`h-4 w-4 ${p.featured ? "fill-butter" : ""}`} />
            </button>
            <button onClick={() => toggle(p, "active")} title={p.active ? "Hide" : "Show"} className="rounded-full p-2 hover:bg-cream">
              {p.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button onClick={() => startEdit(p)} title="Edit" className="rounded-full p-2 hover:bg-cream">
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => remove(p)} title="Delete" className="rounded-full p-2 text-rose-deep hover:bg-cream">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {!picks.length && <p className="rounded-2xl bg-white/70 p-8 text-center text-ink-soft">No picks yet. Add your first one.</p>}
      </ul>
    </div>
  );
}

/** The section's name on the site ("Our Picks" by default, translated). One name for every language. */
function SectionName() {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(() => {
    void loadPicksName().then((n) => {
      setValue(n ?? "");
      setSaved(n ?? "");
    });
  }, []);
  const save = async () => {
    setStatus("saving");
    try {
      await savePicksName(value);
      setSaved(value.trim());
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };
  return (
    <Card className="mb-6 p-5">
      <Field
        label="Section name"
        hint="Shown on the shelf, the /picks page and people's cards. Leave empty for the default (“Our Picks”, translated into each language). A name you type here shows the same in every language."
      >
        <div className="flex flex-wrap gap-2">
          <Input
            className={`${inputCls} flex-1`}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setStatus("idle");
            }}
            maxLength={40}
            placeholder="Our Picks"
          />
          <Button onClick={save} disabled={status === "saving" || value.trim() === saved}>
            {status === "saving" ? "Saving…" : "Save name"}
          </Button>
        </div>
      </Field>
      {status === "saved" && <p className="mt-2 text-sm font-bold text-plum">Saved. Visitors see it on their next visit.</p>}
      {status === "error" && <p className="mt-2 text-sm font-bold text-rose-deep">Couldn't save the name.</p>}
    </Card>
  );
}
