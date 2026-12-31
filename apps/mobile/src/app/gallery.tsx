/**
 * My gallery as its own screen: for wide layouts (no tab bar there), the button on your card, and
 * links shared to the app from other apps (?add=<link>&title=<their title>).
 * On phones the locker's Gallery tab shows the same thing in place (components/Gallery.tsx).
 */
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClayFace } from "@/components/ClayArt";
import { MyGallery } from "@/components/Gallery";
import { Icon, tap } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { colors, controlShadow, fonts } from "@/lib/theme";

export default function GalleryScreen() {
  const t = useT("gallery");
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useLayout();
  // A modal sheet on iPad and the unfolded Duo is narrower than the window: size to the sheet itself.
  const [width, setWidth] = useState(windowWidth);
  // Opened by the share sheet (components/ShareHandler.tsx) with the shared link.
  const { add, title } = useLocalSearchParams<{ add?: string; title?: string }>();
  const pad = 20;
  const inner = Math.min(width - insets.left - insets.right, 1100) - pad * 2;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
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
            <MyGallery width={inner} shared={add ? { url: add, title } : undefined} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
