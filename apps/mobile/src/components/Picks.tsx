/**
 * Picks in the app (same idea as the website's components/picks/Picks.tsx):
 *  - PicksPeek: a sea-glass bar floating at the bottom of the locker, rotating through featured picks.
 *    Tap it for the full picks screen (app/picks.tsx); the ✕ tucks it into a small pill (remembered).
 *  - PickCard: photo-first card with price, ribbon, the owner's note and Shop.
 *  - PicksForPerson: "Picks for Ana" on a person's card, matched to what they love.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { formatPickPrice, picksFor, pickGradient, type GiftPick, type Person } from "@mgl/core";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing, ReduceMotion, useReducedMotion } from "react-native-reanimated";
import { ClayFace } from "./ClayArt";
import { Icon, tap } from "@/components/ui";
import { useT, useTr } from "@/lib/i18n";
import { openPick, usePickImage, usePicks, usePicksName } from "@/lib/picks";
import { colors, controlShadow, fonts, primaryShadow, shadow } from "@/lib/theme";

const TUCK_KEY = "mgl:picksShelf";

/** Photo with a slow zoom, over gradient artwork (shown alone when there's no photo). */
export function PickArt({ pick, style, zoom = true, initial = true }: { pick: GiftPick; style?: ViewStyle; zoom?: boolean; initial?: boolean }) {
  const url = usePickImage(pick.image);
  const [from, to] = pickGradient(pick.id);
  const scale = useSharedValue(1.04);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (zoom && !reducedMotion) scale.value = withRepeat(withTiming(1.12, { duration: 14000, easing: Easing.linear }), -1, true);
    else scale.value = 1.04;
  }, [zoom, scale, reducedMotion]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={[{ overflow: "hidden", backgroundColor: from }, style]}>
      <LinearGradient colors={[to, from]} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 0.9 }} style={{ position: "absolute", inset: 0 }} />
      {url ? (
        <Animated.View style={[{ position: "absolute", inset: 0 }, anim]}>
          <Image source={{ uri: url }} style={{ flex: 1 }} contentFit="cover" transition={400} accessibilityLabel={pick.title} />
        </Animated.View>
      ) : initial ? (
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 120, color: "rgba(255,255,255,0.16)" }}>{(pick.brand ?? pick.title).slice(0, 1)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function PriceChip({ pick }: { pick: GiftPick }) {
  const { locale } = useTr();
  const price = formatPickPrice(pick, locale);
  if (!price) return null;
  return (
    <View style={{ backgroundColor: colors.surface, ...controlShadow, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 }}>
      <ClayFace radius={999} depth={2} />
      <Text style={{ fontFamily: fonts.black, fontSize: 13, color: colors.ink }}>{price}</Text>
    </View>
  );
}

export function PickCard({ pick, width = 290, height = 430, compact }: { pick: GiftPick; width?: number; height?: number; compact?: boolean }) {
  const t = useT("picks");
  const radius = compact ? 22 : 28;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${pick.title}, ${t("shop")}`}
      onPress={() => {
        tap();
        void openPick(pick);
      }}
      style={({ pressed }) => [{ width, minHeight: height, borderRadius: radius, borderCurve: "continuous", backgroundColor: colors.surface, padding: 7, transform: [{ scale: pressed ? 0.98 : 1 }] }, shadow]}
    >
      <ClayFace radius={radius} depth={5} />
      <View style={{ borderRadius: radius - 6, borderCurve: "continuous", overflow: "hidden" }}>
        <PickArt pick={pick} style={{ height: Math.round(height * (compact ? 0.48 : 0.49)) }} />
        <View style={{ position: "absolute", top: 8, left: 8, right: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 5 }}>
          {pick.badge && !compact ? (
            <View style={{ backgroundColor: colors.rose, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, flexShrink: 1 }}>
              <ClayFace tone="primary" radius={999} depth={2} />
              <Text style={{ fontFamily: fonts.black, fontSize: 11, color: colors.white }}>{pick.badge}</Text>
            </View>
          ) : <View />}
          <PriceChip pick={pick} />
        </View>
      </View>
      <View style={{ flex: 1, padding: compact ? 8 : 13, gap: 5 }}>
        {pick.brand && <Text style={{ fontFamily: fonts.black, fontSize: 11, color: colors.plum, textTransform: "uppercase" }} numberOfLines={1}>{pick.brand}</Text>}
        <Text style={{ fontFamily: fonts.display, fontSize: compact ? 16 : 24, lineHeight: compact ? 21 : 28, color: colors.ink }} numberOfLines={compact ? 2 : 3}>{pick.title}</Text>
        {!compact && pick.note && <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft }} numberOfLines={3}>“{pick.note}”</Text>}
        <View style={{ flex: 1 }} />
        <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.rose, borderRadius: 999, paddingHorizontal: compact ? 12 : 18, paddingVertical: compact ? 7 : 10 }}>
          <ClayFace tone="primary" radius={999} depth={3} />
          <Text style={{ fontFamily: fonts.black, color: colors.white, fontSize: compact ? 13 : 15 }}>{t("shop")}</Text>
          <Icon name="arrow.up.right" size={compact ? 11 : 13} color={colors.white} />
        </View>
      </View>
    </Pressable>
  );
}

/** The floating bar at the bottom of the locker. */
export function PicksPeek({ bottom, inline = false }: { bottom: number; inline?: boolean }) {
  const t = useT("picks");
  const name = usePicksName();
  const picks = usePicks();
  const [tucked, setTucked] = useState<boolean>();
  const [i, setI] = useState(0);
  const featured = useMemo(() => {
    const f = (picks ?? []).filter((p) => p.featured);
    return f.length ? f : (picks ?? []).slice(0, 4);
  }, [picks]);

  useEffect(() => {
    void AsyncStorage.getItem(TUCK_KEY).then((v) => setTucked(v === "tucked"));
  }, []);
  useEffect(() => {
    if (tucked || featured.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % featured.length), 5000);
    return () => clearInterval(id);
  }, [tucked, featured.length]);

  const tuck = (v: boolean) => {
    tap();
    setTucked(v);
    void AsyncStorage.setItem(TUCK_KEY, v ? "tucked" : "peek");
  };
  if (tucked === undefined || !featured.length) return null;
  const current = featured[i % featured.length]!;

  if (tucked)
    return (
      <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(200)} style={inline ? { alignSelf: "flex-end", marginRight: 16, marginBottom: 8 } : { position: "absolute", right: 16, bottom }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("open")}
          onPress={() => tuck(false)}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.plum, ...primaryShadow, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11 }}
        >
          <ClayFace tone="teal" radius={999} depth={3} />
          <Icon name="sparkles" size={15} color={colors.white} />
          <Text style={{ fontFamily: fonts.black, color: colors.white, fontSize: 14 }}>{t("tab")}</Text>
        </Pressable>
      </Animated.View>
    );

  return (
    <Animated.View entering={FadeInDown.duration(350).reduceMotion(ReduceMotion.System)} exiting={FadeOutDown.duration(250).reduceMotion(ReduceMotion.System)} style={inline ? { marginHorizontal: 12, marginBottom: 10, alignItems: "center" } : { position: "absolute", left: 12, right: 12, bottom, alignItems: "center" }}>
      <View style={{ width: "100%", maxWidth: 560, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.plum, borderRadius: 26, borderCurve: "continuous", padding: 8, paddingRight: 8, ...primaryShadow }}>
        <ClayFace tone="teal" radius={26} depth={4} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("open")}
          onPress={() => {
            tap();
            router.push("/picks");
          }}
          style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}
        >
          <Animated.View key={current.id} entering={FadeIn.duration(450)} exiting={FadeOut.duration(450)}>
            <PickArt pick={current} zoom={false} initial={false} style={{ width: 52, height: 52, borderRadius: 16 }} />
          </Animated.View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name="sparkles" size={10} color={colors.white} />
              <Text style={{ fontFamily: fonts.black, fontSize: 10, letterSpacing: 2, color: colors.white, textTransform: "uppercase" }}>{name ?? t("eyebrow")}</Text>
            </View>
            <Animated.Text key={current.id} entering={FadeIn} exiting={FadeOut} numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.white }}>
              {current.title}
            </Animated.Text>
          </View>
          <View style={{ ...controlShadow, width: 38, height: 38, borderRadius: 19, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" }}>
            <ClayFace radius={19} depth={3} />
            <Icon name="chevron.up" size={15} />
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t("hide")} hitSlop={8} onPress={() => tuck(true)} style={{ padding: 8 }}>
          <Icon name="xmark" size={13} color="rgba(255,255,255,0.6)" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

/** "Picks for Ana" on a person's card; nothing when none of the picks fit. */
export function PicksForPerson({ person }: { person: Person }) {
  const t = useT("picks");
  const name = usePicksName();
  const picks = usePicks();
  const matches = useMemo(() => picksFor(person, picks ?? []), [person, picks]);
  if (!matches.length) return null;
  return (
    <View style={{ backgroundColor: colors.aqua, borderRadius: 26, borderCurve: "continuous", paddingVertical: 18, gap: 4, ...shadow }}>
      <ClayFace tone="aqua" radius={26} depth={5} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name="sparkles" size={11} color={colors.plum} />
          <Text style={{ fontFamily: fonts.black, fontSize: 11, letterSpacing: 2, color: colors.plum, textTransform: "uppercase" }}>{name ?? t("eyebrow")}</Text>
        </View>
        <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginTop: 2 }}>{t("forPerson", { name: person.name.split(" ")[0]! })}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft }}>{t("forPersonBody")}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 }}>
        {matches.map((p) => (
          <PickCard key={p.id} pick={p} compact width={180} height={240} />
        ))}
      </ScrollView>
      <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.inkSoft, paddingHorizontal: 18, marginTop: 10 }}>{t("disclosure")}</Text>
    </View>
  );
}
