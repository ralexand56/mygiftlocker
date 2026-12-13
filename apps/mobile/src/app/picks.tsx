/**
 * Our Picks, full screen: a swipeable row of big cards (featured first), then everything in a
 * grid you can filter by tag. Dark, so it reads as its own space apart from the pastel locker.
 */
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NIGHT, PickCard } from "@/components/Picks";
import { Icon, tap } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useLayout } from "@/lib/layout";
import { usePicks, usePicksName } from "@/lib/picks";
import { colors, fonts } from "@/lib/theme";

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
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: 20, flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Icon name="sparkles" size={12} color={colors.rose} />
              <Text style={{ fontFamily: fonts.black, fontSize: 12, letterSpacing: 2.4, color: colors.rose, textTransform: "uppercase" }}>{name ?? t("eyebrow")}</Text>
            </View>
            <Text style={{ fontFamily: fonts.display, fontSize: 36, lineHeight: 40, color: colors.white, marginTop: 6 }}>{t("title")}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 16, color: "rgba(255,255,255,0.68)", marginTop: 6 }}>{t("lede")}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("close")}
            onPress={() => {
              tap();
              router.back();
            }}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" }}
          >
            <Icon name="xmark" size={15} color={colors.white} />
          </Pressable>
        </View>

        {picks === undefined ? (
          <ActivityIndicator color={colors.rose} style={{ marginTop: 60 }} />
        ) : !picks.length ? (
          <Text style={{ fontFamily: fonts.body, color: "rgba(255,255,255,0.5)", padding: 20 }}>{t("empty")}</Text>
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
                <Animated.View key={p.id} entering={FadeInDown.delay(n * 70).springify().damping(16)}>
                  <PickCard pick={p} width={big} height={big * 1.45} />
                </Animated.View>
              ))}
            </ScrollView>

            {tags.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 14 }}>
                {[null, ...tags].map((x) => {
                  const on = tag === x;
                  return (
                    <Pressable
                      key={x ?? "all"}
                      onPress={() => {
                        tap();
                        setTag(x);
                      }}
                      style={{ borderRadius: 999, paddingHorizontal: 15, paddingVertical: 8, backgroundColor: on ? colors.white : "rgba(255,255,255,0.1)" }}
                    >
                      <Text style={{ fontFamily: fonts.bold, color: on ? colors.ink : "rgba(255,255,255,0.85)", textTransform: "capitalize" }}>{x ?? t("all")}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, maxWidth: 1000, alignSelf: "center", width: "100%" }}>
              {shown.map((p) => (
                <Animated.View key={p.id} layout={LinearTransition.springify().damping(18)}>
                  <PickCard pick={p} compact width={cell} height={cell * 1.35} />
                </Animated.View>
              ))}
            </View>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: "rgba(255,255,255,0.42)", paddingHorizontal: 20, marginTop: 24 }}>{t("disclosure")}</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}
