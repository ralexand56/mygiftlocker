import { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition, ReduceMotion } from "react-native-reanimated";
import { PickCard } from "@/components/Picks";
import { Chip, ClayHero } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { usePicks } from "@/lib/picks";
import { colors, fonts } from "@/lib/theme";

/**
 * Our Picks: the hero, a swipeable row of big cards (featured first), then everything in a grid you
 * can filter by tag. Shown as the locker's Picks tab on phones and as the /picks screen.
 * `width` is the full width it may use; it pads its own edges by 20.
 */
export function PicksBody({ width }: { width: number }) {
  const t = useT("picks");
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
    <View>
      <View style={{ paddingHorizontal: 20 }}>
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
    </View>
  );
}
