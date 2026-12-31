/**
 * Our Picks as its own screen: for wide layouts (no tab bar there), the peek bar and links. On
 * phones the locker's Picks tab shows the same PicksBody in place.
 */
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PicksBody } from "@/components/PicksBody";
import { ClayFace } from "@/components/ClayArt";
import { Icon, tap } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { usePicksName } from "@/lib/picks";
import { colors, fonts, controlShadow } from "@/lib/theme";

export default function PicksScreen() {
  const t = useT("picks");
  const name = usePicksName();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useLayout();
  // A modal sheet on iPad and the unfolded Duo is narrower than the window: size to the sheet itself.
  const [width, setWidth] = useState(windowWidth);

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: 20, paddingBottom: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.plum }}>{name ?? t("eyebrow")}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t("close")} onPress={() => { tap(); if (router.canGoBack()) router.back(); else router.replace("/"); }} style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, controlShadow]}>
            <ClayFace radius={21} depth={3} />
            <Icon name="xmark" size={15} />
          </Pressable>
        </View>
        <PicksBody width={width - insets.left - insets.right} />
      </ScrollView>
    </View>
  );
}
