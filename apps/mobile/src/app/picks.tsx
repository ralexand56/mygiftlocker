/**
 * Our Picks, full screen: a swipeable row of big cards (featured first), then everything in a
 * grid you can filter by tag. Uses the locker’s warm porcelain and sea-glass surfaces.
 */
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PickCard } from "@/components/Picks";
import { ClayFace } from "@/components/ClayArt";
import { Chip, ClayHero, Icon, tap } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { usePicks, usePicksName } from "@/lib/picks";
import { colors, fonts, controlShadow } from "@/lib/theme";

export default function PicksScreen() {
  const t = useT("picks");
  const name = usePicksName();
  const insets = useSafeAreaInsets();
  const { width } = useLayout();
  const picks = usePicks();
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of picks ?? []) for (const x of p.tags) count.set(x, (count.get(x) ?? 0) + 1);
    return [...count.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x]) => x);
  }, [picks]);
  const big = Math.min(width - 72, 320);
  const cols = width >= 600 ? 3 : 2;
  const cell = (Math.min(width, 1000) - 32 - (cols - 1) * 12) / cols;
  const shown = (picks ?? []).filter((p) => !tag || p.tags.includes(tag));

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: 20, gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.plum }}>{name ?? t("eyebrow")}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t("close")} onPress={() => { tap(); if (router.canGoBack()) router.back(); else router.replace("/"); }} style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, controlShadow]}>
              <ClayFace radius={21} depth={3} />
              <Icon name="xmark" size={15} />
            </Pressable>
          </View>
          <ClayHero title={t("title")} body={t("lede")} icon="heart" tone="aqua" />
        </View>

        {picks === undefined ? (
          <ActivityIndicator color={colors.rose} style={{ marginTop: 60 }} />
        ) : !picks.length ? (
          <Text style={{ fontFamily: fonts.body, color: colors.inkSoft, padding: 20 }}>{t("empty")}</Text>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={big + 14}
              decelerationRate="fast"
              contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingVertical: 22 }}
            >
              {picks.slice(0, 6).map((p, n) => (
                <Animated.View key={p.id} entering={FadeInDown.delay(n * 70).duration(400).reduceMotion(ReduceMotion.System)}>
                  <PickCard pick={p} width={big} height={big * 1.45} />
                </Animated.View>
              ))}
            </ScrollView>

            {tags.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 16 }}>
                {[null, ...tags].map((x) => {
                  const on = tag === x;
                  return (
                    <Chip key={x ?? "all"} label={x ?? t("all")} active={on} onPress={() => setTag(x)} />
                  );
                })}
              </ScrollView>
            )}

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, maxWidth: 1000, alignSelf: "center", width: "100%" }}>
              {shown.map((p) => (
                <Animated.View key={p.id} layout={LinearTransition.duration(300).reduceMotion(ReduceMotion.System)}>
                  <PickCard pick={p} compact width={cell} height={cell * 1.35} />
                </Animated.View>
              ))}
            </View>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft, paddingHorizontal: 20, marginTop: 24 }}>{t("disclosure")}</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}
