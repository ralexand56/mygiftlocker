/**
 * Gallery: things saved from the web, as a Pinterest-style picture grid.
 *  - GalleryGrid: the grid (two columns on phones, three or four when there's room). Your own
 *    items have a menu (who sees it, remove); someone else's open their shop with affiliate tags.
 *  - GalleryAdd: paste a link, check what the backend found, pick who sees it, save.
 *  - PersonGallery: "Ana's gallery" on a person's card (only what they shared with you).
 */
import { addToGallery, formatPickPrice, isAmazonLink, MAX_GALLERY_ITEMS, normalizeLink, pickGradient, pickShopUrl, type GalleryItem, type GalleryVisibility, type GiftPick, type LinkPreview, type Person } from "@mgl/core";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { ActionSheetIOS, Alert, Linking, Platform, Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition, ReduceMotion } from "react-native-reanimated";
import { useLocale, useT } from "@/lib/i18n";
import { useUser } from "@/lib/auth";
import { giftAffiliate, previewLink, saveGallery, useLocker } from "@/lib/store";
import { colors, controlShadow, fonts, shadow } from "@/lib/theme";
import { ClayFace } from "./ClayArt";
import { Button, Card, Chip, ClayHero, ErrorText, Field, Icon, Input, SectionTitle, styles, tap } from "./ui";

const GAP = 12;

/** Columns for a width: 2 on phones, 3 on the unfolded Duo, 4 on a big iPad. */
export const galleryColumns = (width: number) => (width >= 1000 ? 4 : width >= 600 ? 3 : 2);

const priceOf = (i: GalleryItem, locale: string) => (i.price === undefined ? null : formatPickPrice({ price: i.price, currency: i.currency } as GiftPick, locale));

function Tile({ item, width, own, onMenu }: { item: GalleryItem; width: number; own: boolean; onMenu?: (i: GalleryItem) => void }) {
  const t = useT("gallery");
  const locale = useLocale();
  // Photos keep their own shape (that's what makes it a board); until one loads, a soft 4:5.
  const [ratio, setRatio] = useState(0.8);
  const [from, to] = pickGradient(item.id);
  const price = priceOf(item, locale);
  const open = () => {
    tap();
    void Linking.openURL(own ? item.url : pickShopUrl(item.url, giftAffiliate)).catch(() => {});
  };
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${item.title}${item.site ? `, ${item.site}` : ""}`}
      accessibilityHint={t("open")}
      onPress={open}
      onLongPress={own && onMenu ? () => onMenu(item) : undefined}
      style={({ pressed }) => [{ width, borderRadius: 22, borderCurve: "continuous", backgroundColor: colors.surface, padding: 5, transform: [{ scale: pressed ? 0.98 : 1 }] }, shadow]}
    >
      <ClayFace radius={22} depth={4} />
      <View style={{ borderRadius: 17, borderCurve: "continuous", overflow: "hidden", backgroundColor: from }}>
        {item.image ? (
          <Image
            source={{ uri: item.image }}
            style={{ width: width - 10, aspectRatio: ratio }}
            contentFit="cover"
            transition={300}
            onLoad={(e) => {
              const { width: w, height: h } = e.source;
              if (w && h) setRatio(Math.min(1.4, Math.max(0.6, w / h)));
            }}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={{ width: width - 10, aspectRatio: 1.1, justifyContent: "center", alignItems: "center", padding: 12 }}>
            <LinearGradient colors={[to, from]} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 0.9 }} style={{ position: "absolute", inset: 0 }} />
            <Text style={{ fontFamily: fonts.display, fontSize: 64, color: "rgba(255,255,255,0.3)" }}>{(item.site ?? item.title).slice(0, 1)}</Text>
          </View>
        )}
        {price && (
          <View style={{ position: "absolute", top: 7, right: 7, backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, ...controlShadow }}>
            <Text style={{ fontFamily: fonts.black, fontSize: 12, color: colors.ink }}>{price}</Text>
          </View>
        )}
        {own && item.visibility === "me" && (
          <View style={{ position: "absolute", top: 7, left: 7, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(41,45,40,0.72)", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Icon name="lock" size={11} color={colors.white} />
            <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.white }}>{t("private")}</Text>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: 7, paddingTop: 8, paddingBottom: 6, gap: 2 }}>
        {!!item.site && <Text style={{ fontFamily: fonts.black, fontSize: 11, letterSpacing: 0.6, color: colors.plum, textTransform: "uppercase" }} numberOfLines={1}>{item.site}</Text>}
        <Text style={{ fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: colors.ink }} numberOfLines={3}>{item.title}</Text>
        {!!item.note && <Text style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.inkSoft }} numberOfLines={2}>“{item.note}”</Text>}
      </View>
      {own && onMenu && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("remove")}, ${item.visibility === "me" ? t("makeShared") : t("makePrivate")}`}
          hitSlop={8}
          onPress={() => onMenu(item)}
          style={{ position: "absolute", right: 10, bottom: 10, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, ...controlShadow }}
        >
          <Icon name="ellipsis" size={14} />
        </Pressable>
      )}
    </Pressable>
  );
}

/** Items in columns, each placed in the column that's shortest so far (by a rough height guess). */
export function GalleryGrid({ items, width, own = false, onMenu }: { items: GalleryItem[]; width: number; own?: boolean; onMenu?: (i: GalleryItem) => void }) {
  const cols = galleryColumns(width);
  const cell = Math.floor((width - GAP * (cols - 1)) / cols);
  const columns: GalleryItem[][] = Array.from({ length: cols }, () => []);
  const heights = Array(cols).fill(0) as number[];
  for (const item of items) {
    const c = heights.indexOf(Math.min(...heights));
    columns[c]!.push(item);
    heights[c]! += (item.image ? 1.25 : 0.9) * cell + 70 + (item.note ? 34 : 0);
  }
  return (
    <View style={{ flexDirection: "row", gap: GAP, alignItems: "flex-start" }}>
      {columns.map((col, c) => (
        <View key={c} style={{ width: cell, gap: GAP }}>
          {col.map((item, n) => (
            <Animated.View key={item.id} entering={FadeInDown.delay(Math.min(n * cols + c, 10) * 40).duration(350).reduceMotion(ReduceMotion.System)} layout={LinearTransition.reduceMotion(ReduceMotion.System)}>
              <Tile item={item} width={cell} own={own} onMenu={onMenu} />
            </Animated.View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Long-press (or ⋯) menu on your own item: who sees it, open, remove. */
export function galleryMenu(item: GalleryItem, t: (k: string) => string, actions: { setVisibility: (v: GalleryVisibility) => void; remove: () => void }) {
  const toggle = item.visibility === "me" ? t("makeShared") : t("makePrivate");
  const run = (i: number) => {
    if (i === 0) actions.setVisibility(item.visibility === "me" ? "people" : "me");
    if (i === 1) void Linking.openURL(item.url).catch(() => {});
    if (i === 2) actions.remove();
  };
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions({ title: item.title, options: [toggle, t("open"), t("remove"), t("cancel")], destructiveButtonIndex: 2, cancelButtonIndex: 3 }, run);
  } else {
    Alert.alert(item.title, undefined, [
      { text: toggle, onPress: () => run(0) },
      { text: t("remove"), style: "destructive", onPress: () => run(2) },
      { text: t("cancel"), style: "cancel" },
    ]);
  }
}

/** Paste a link → the backend reads the page → pick who sees it → save. */
export function GalleryAdd({ count, onSave, onCancel, initialVisibility = "people", shared }: { count: number; onSave: (item: Omit<GalleryItem, "id" | "addedAt">) => Promise<void>; onCancel?: () => void; initialVisibility?: GalleryVisibility; shared?: SharedLink }) {
  const t = useT("gallery");
  const [link, setLink] = useState(shared?.url ?? "");
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [visibility, setVisibility] = useState<GalleryVisibility>(initialVisibility);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const full = count >= MAX_GALLERY_ITEMS;

  const lookUp = async (raw = link) => {
    const url = normalizeLink(raw);
    if (!url) return setError(t("invalid"));
    setError(null);
    setBusy(true);
    try {
      const p = await previewLink(url);
      setPreview(p);
      setTitle(p.title ?? "");
    } catch {
      // The page couldn't be read: they can still save it with a name of their own.
      setPreview({ url });
    } finally {
      setBusy(false);
    }
  };
  // Shared from another app: look the page up straight away, keeping their app's title as a fallback.
  useEffect(() => {
    if (!shared) return;
    void lookUp(shared.url).then(() => setTitle((x) => x || shared.title || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared?.url]);
  const paste = async () => {
    tap();
    const text = (await Clipboard.getStringAsync().catch(() => "")).trim();
    const found = text.match(/https?:\/\/\S+/)?.[0] ?? text;
    setLink(found);
    if (normalizeLink(found)) void lookUp(found);
  };
  const save = async () => {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      await onSave({ url: preview.url, title: title.trim() || preview.title || preview.url, image: preview.image, site: preview.site, price: preview.price, currency: preview.currency, note: note.trim() || undefined, visibility });
      setLink("");
      setPreview(null);
      setTitle("");
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (full) return <Card><Text style={styles.body}>{t("full", { max: MAX_GALLERY_ITEMS })}</Text></Card>;
  return (
    <Card style={{ gap: 4 }}>
      <Text style={styles.h3}>{t("add")}</Text>
      <Field label={t("linkLabel")}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <Input
            value={link}
            onChangeText={(v) => {
              setLink(v);
              setPreview(null);
            }}
            placeholder={t("linkPlaceholder")}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={() => void lookUp()}
            style={{ flex: 1 }}
            accessibilityLabel={t("linkLabel")}
          />
          <Button small variant="soft" icon="doc.on.clipboard" title={t("paste")} onPress={() => void paste()} />
        </View>
      </Field>
      {!preview && (
        <Button small title={busy ? t("loading") : t("lookUp")} busy={busy} disabled={!link.trim()} onPress={() => void lookUp()} style={{ alignSelf: "flex-start", marginTop: 12 }} />
      )}
      {preview && (
        <Animated.View entering={FadeInDown.duration(300).reduceMotion(ReduceMotion.System)} style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", gap: 12, marginTop: 14, alignItems: "center" }}>
            {preview.image ? (
              <Image source={{ uri: preview.image }} style={{ width: 76, height: 76, borderRadius: 16 }} contentFit="cover" />
            ) : (
              <View style={{ width: 76, height: 76, borderRadius: 16, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}>
                <Icon name="link" size={24} color={colors.plum} />
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              {!!preview.site && <Text style={{ fontFamily: fonts.black, fontSize: 11, letterSpacing: 0.6, color: colors.plum, textTransform: "uppercase" }}>{preview.site}</Text>}
              {!preview.image && isAmazonLink(preview.url) && <Text style={[styles.body, { fontSize: 12, lineHeight: 16 }]}>{t("amazonNoPhoto")}</Text>}
            </View>
          </View>
          <Field label={t("titleLabel")}>
            <Input value={title} onChangeText={setTitle} maxLength={120} accessibilityLabel={t("titleLabel")} />
          </Field>
          <Field label={t("noteLabel")}>
            <Input value={note} onChangeText={setNote} placeholder={t("notePlaceholder")} maxLength={200} accessibilityLabel={t("noteLabel")} />
          </Field>
          <Text style={styles.label}>{t("whoSees")}</Text>
          <View style={styles.chips} accessibilityRole="radiogroup">
            <Chip label={`🔒 ${t("me")}`} active={visibility === "me"} onPress={() => setVisibility("me")} />
            <Chip label={`👥 ${t("people")}`} active={visibility === "people"} onPress={() => setVisibility("people")} />
          </View>
          <Text style={[styles.body, { fontSize: 13, marginTop: 6 }]}>{visibility === "me" ? t("meHint") : t("peopleHint")}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            <Button title={t("save")} icon="plus" busy={busy} onPress={() => void save()} />
            <Button variant="ghost" title={t("cancel")} onPress={() => { setPreview(null); setLink(""); onCancel?.(); }} />
          </View>
        </Animated.View>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}

/** On someone's card: what they saved for their people (synced from their own profile). */
export function PersonGallery({ person: p, width }: { person: Person; width: number }) {
  const t = useT("gallery");
  if (!p.gallery?.length) return null;
  const first = p.name.split(" ")[0] ?? p.name;
  return (
    <View>
      <SectionTitle icon="photo.on.rectangle">{t("theirs", { name: first })}</SectionTitle>
      <Text style={[styles.body, { fontSize: 14, marginTop: -4, marginBottom: 12 }]}>{t("theirsBody")}</Text>
      <GalleryGrid items={p.gallery} width={width} />
    </View>
  );
}

/**
 * Your gallery: the hero, "Add a link" and your board. Shown as the locker's Gallery tab on phones
 * and as the /gallery screen (wide layouts, the button on your card). `width` is the content width.
 */
/** A link shared to the app from another app's share sheet. */
export type SharedLink = { url: string; title?: string };

export function MyGallery({ width, shared }: { width: number; shared?: SharedLink }) {
  const t = useT("gallery");
  const user = useUser();
  const { self } = useLocker();
  const gallery = self?.gallery ?? [];
  const [error, setError] = useState<string | null>(null);
  const name = self?.name ?? (user?.hasName ? user.name : "");
  const save = async (next: GalleryItem[]) => {
    setError(null);
    try {
      await saveGallery(user?.sub, name, next);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const menu = (item: GalleryItem) =>
    galleryMenu(item, t, {
      setVisibility: (visibility) => void save(gallery.map((g) => (g.id === item.id ? { ...g, visibility } : g))),
      remove: () => void save(gallery.filter((g) => g.id !== item.id)),
    });
  // New items start with whatever they picked last time.
  const lastVisibility = gallery[0]?.visibility ?? "people";
  return (
    <View style={{ gap: 14 }}>
      <ClayHero title={t("title")} body={t("lede")} icon="photo.on.rectangle" tone="peach" />
      <GalleryAdd key={`${lastVisibility} ${shared?.url ?? ""}`} count={gallery.length} initialVisibility={lastVisibility} shared={shared} onSave={(item) => saveGallery(user?.sub, name, addToGallery(gallery, item))} />
      <ErrorText>{error}</ErrorText>
      {gallery.length ? (
        <GalleryGrid items={gallery} width={width} own onMenu={menu} />
      ) : (
        <Text style={[styles.body, { textAlign: "center", paddingVertical: 24 }]}>{t("empty")}</Text>
      )}
    </View>
  );
}
