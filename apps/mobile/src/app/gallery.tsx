/**
 * My gallery: things you've saved from the web, as a picture board. Add a link at the top; each
 * item is "Just me" or "My people" (connected lockers see only those). Lives on your own profile.
 */
import { addToGallery, type GalleryItem, type GalleryVisibility } from "@mgl/core";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClayFace } from "@/components/ClayArt";
import { GalleryAdd, GalleryGrid, galleryMenu } from "@/components/Gallery";
import { ClayHero, ErrorText, Icon, styles, tap } from "@/components/ui";
import { useUser } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { saveGallery, useLocker } from "@/lib/store";
import { colors, controlShadow, fonts } from "@/lib/theme";

export default function GalleryScreen() {
  const t = useT("gallery");
  const insets = useSafeAreaInsets();
  const { width } = useLayout();
  const user = useUser();
  const { self } = useLocker();
  const gallery = self?.gallery ?? [];
  const [error, setError] = useState<string | null>(null);
  const name = self?.name ?? (user?.hasName ? user.name : "");
  const pad = 20;
  const inner = Math.min(width - insets.left - insets.right, 1100) - pad * 2;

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
      setVisibility: (visibility: GalleryVisibility) => void save(gallery.map((g) => (g.id === item.id ? { ...g, visibility } : g))),
      remove: () => void save(gallery.filter((g) => g.id !== item.id)),
    });
  // New items start with whatever they picked last time.
  const lastVisibility = gallery[0]?.visibility ?? "people";

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: insets.bottom + 40 }}>
          <View style={{ paddingHorizontal: pad, gap: 14, width: inner + pad * 2, alignSelf: "center" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.plum }}>{t("title")}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("close")}
                onPress={() => {
                  tap();
                  if (router.canGoBack()) router.back();
                  else router.replace("/");
                }}
                style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, controlShadow]}
              >
                <ClayFace radius={21} depth={3} />
                <Icon name="xmark" size={15} />
              </Pressable>
            </View>
            <ClayHero title={t("title")} body={t("lede")} icon="photo.on.rectangle" tone="peach" />
            <GalleryAdd key={lastVisibility} count={gallery.length} initialVisibility={lastVisibility} onSave={(item) => saveGallery(user?.sub, name, addToGallery(gallery, item))} />
            <ErrorText>{error}</ErrorText>
            {gallery.length ? (
              <GalleryGrid items={gallery} width={inner} own onMenu={menu} />
            ) : (
              <Text style={[styles.body, { textAlign: "center", paddingVertical: 24 }]}>{t("empty")}</Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
