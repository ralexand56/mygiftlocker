import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { colors } from "@/lib/theme";

// Keep the face nearly uniform. All edge lighting follows the actual corner curve.
const lighting = {
  porcelain: ["#FDF4E9", "#FCF1E5"],
  butter: ["#FBE9BF", "#F7E3B4"],
  mint: ["#DAE7D6", "#D1E0CC"],
  aqua: ["#BCD8D3", "#ACCBC7"],
  peach: ["#F6D6BE", "#F0CAB2"],
  sage: ["#C5D5BB", "#B9CBAE"],
  primary: ["#507157", "#45654F"],
  teal: ["#47736C", "#3D665F"],
  danger: ["#AB4749", "#A03D40"],
} as const;

export type ClayTone = keyof typeof lighting;

/** Depth controls the softness of the bevel, never the size of the face. */
export function ClayFace({ tone = "porcelain", radius = 28, depth = 4 }: { tone?: ClayTone; radius?: number; depth?: number }) {
  const dark = tone === "primary" || tone === "teal" || tone === "danger";
  const blur = Math.min(3, Math.max(1.5, depth * 0.5));
  const curve = { borderRadius: radius, borderCurve: "continuous" } as const;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, curve, { overflow: "hidden" }]}>
      <LinearGradient colors={lighting[tone]} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, curve, {
        boxShadow: [
          { inset: true, offsetX: 0.5, offsetY: 1, blurRadius: blur, color: dark ? "rgba(255,249,230,0.17)" : "rgba(255,253,245,0.62)" },
          { inset: true, offsetX: -0.5, offsetY: -1, blurRadius: blur, color: dark ? "rgba(22,44,31,0.15)" : "rgba(96,73,49,0.10)" },
        ],
      }]} />
    </View>
  );
}

/** A quiet sculptural background for the auth and invite journeys. */
export function ClayBackdrop() {
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      <View style={[s.shape, { width: 330, height: 285, left: -130, top: -88, borderRadius: 130, backgroundColor: colors.aqua, transform: [{ rotate: "-22deg" }] }]}>
        <ClayFace tone="aqua" radius={130} depth={14} />
      </View>
      <View style={[s.shape, { width: 270, height: 240, right: -125, bottom: -65, borderRadius: 110, backgroundColor: colors.sage, transform: [{ rotate: "24deg" }] }]}>
        <ClayFace tone="sage" radius={110} depth={12} />
      </View>
      <View style={[s.shape, { width: 132, height: 132, right: -42, top: 82, borderRadius: 66, backgroundColor: colors.peach }]}>
        <ClayFace tone="peach" radius={66} depth={9} />
      </View>
    </View>
  );
}

/** Decorative only: native gradients and rounded shapes, never an interactive overlay. */
export function ClayShapes({ variant = "aqua" }: { variant?: "aqua" | "sage" | "peach" }) {
  const main = variant === "sage" ? colors.sage : variant === "peach" ? colors.peach : colors.aqua;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeInRight.duration(550).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: main, right: -60, top: -108, width: 240, height: 218, borderRadius: 90, transform: [{ rotate: "-28deg" }] }]}><ClayFace tone={variant} radius={90} depth={10} /></Animated.View>
      <Animated.View entering={FadeInDown.duration(650).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: colors.peach, right: -45, bottom: -115, width: 202, height: 186, borderRadius: 82, transform: [{ rotate: "-24deg" }] }]}><ClayFace tone="peach" radius={82} depth={9} /></Animated.View>
      <Animated.View entering={FadeInDown.duration(750).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: colors.mint, left: -47, bottom: -114, width: 190, height: 166, borderRadius: 72, transform: [{ rotate: "26deg" }] }]}><ClayFace tone="mint" radius={72} depth={8} /></Animated.View>
    </View>
  );
}

/** Small sculptural wrapped gift, built from native views rather than an emoji. */
export function ClayGift() {
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={s.gift}>
      <View style={s.loopLeft} />
      <View style={s.loopRight} />
      <LinearGradient colors={["#FFF6E8", "#F0DECA", "#CDB49A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.box}>
        <LinearGradient colors={["#C4D4B7", "#99B194", "#779575"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.ribbon} />
      </LinearGradient>
      <LinearGradient colors={["#FFF5E5", "#F3E2CE", "#CDB49A"]} style={s.lid}>
        <LinearGradient colors={["#C4D4B7", "#99B194", "#779575"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.ribbon} />
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  shape: { position: "absolute", borderCurve: "continuous", shadowColor: "#515C48", shadowOffset: { width: 2, height: 6 }, shadowOpacity: 0.23, shadowRadius: 10, elevation: 2 },
  gift: { width: 92, height: 110, alignItems: "center", justifyContent: "flex-end" },
  box: { width: 76, height: 65, borderRadius: 15, borderCurve: "continuous", overflow: "hidden", alignItems: "center", elevation: 3 },
  lid: { position: "absolute", bottom: 48, width: 86, height: 22, borderRadius: 12, borderCurve: "continuous", overflow: "hidden", alignItems: "center", elevation: 4 },
  ribbon: { width: 18, height: "100%", backgroundColor: "#8FA98A" },
  loopLeft: { position: "absolute", width: 37, height: 24, top: 17, left: 10, borderWidth: 8, borderColor: "#8FA98A", borderRadius: 19, transform: [{ rotate: "30deg" }] },
  loopRight: { position: "absolute", width: 37, height: 24, top: 17, right: 10, borderWidth: 8, borderColor: "#8FA98A", borderRadius: 19, transform: [{ rotate: "-30deg" }] },
});
