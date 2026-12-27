import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { colors, inset, raised } from "@/lib/theme";

// Match the website's clay palette and 54% midtone stop.
const lighting = {
  porcelain: ["#FFF8ED", colors.surface, "#E8D8C5"],
  butter: ["#FFF0C9", colors.butter, "#DFC792"],
  mint: ["#E8EFDF", colors.mint, "#B3C7AF"],
  aqua: ["#CFE4DF", colors.aqua, "#80A6A4"],
  peach: ["#FFE3CB", colors.peach, "#D4AE96"],
  sage: ["#D7E2C8", colors.sage, "#A4BA99"],
  primary: ["#587961", colors.rose, "#385740"],
  teal: ["#527D75", colors.plum, "#30534E"],
  danger: ["#B44D4F", colors.roseDeep, "#893334"],
} as const;

const bevel = {
  control: inset(
    { offsetX: 2, offsetY: 3, blurRadius: 5, color: "rgba(255,250,237,0.52)" },
    { offsetX: -2, offsetY: -3, blurRadius: 5, color: "rgba(94,76,56,0.11)" },
  ),
  surface: inset(
    { offsetX: 3, offsetY: 5, blurRadius: 9, color: "rgba(255,250,237,0.48)" },
    { offsetX: -3, offsetY: -5, blurRadius: 10, color: "rgba(94,76,56,0.10)" },
  ),
  dark: inset(
    { offsetX: 2, offsetY: 4, blurRadius: 7, color: "rgba(255,250,237,0.13)" },
    { offsetX: -2, offsetY: -4, blurRadius: 7, color: "rgba(27,48,36,0.22)" },
  ),
  landscape: inset(
    { offsetX: 4, offsetY: 7, blurRadius: 15, color: "rgba(255,248,230,0.36)" },
    { offsetX: -4, offsetY: -6, blurRadius: 12, color: "rgba(70,78,55,0.12)" },
  ),
};

export type ClayTone = keyof typeof lighting;

/** Depth controls the softness of the bevel, never the size of the face. */
export function ClayFace({ tone = "porcelain", radius = 28, depth = 4 }: { tone?: ClayTone; radius?: number; depth?: number }) {
  const dark = tone === "primary" || tone === "teal" || tone === "danger";
  const boxShadow = dark ? bevel.dark : depth <= 3 ? bevel.control : depth >= 8 ? bevel.landscape : bevel.surface;
  const curve = { borderRadius: radius, borderCurve: "continuous" } as const;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, curve, { overflow: "hidden" }]}>
      <LinearGradient colors={lighting[tone]} locations={[0, 0.54, 1]} start={{ x: 0.29, y: 0 }} end={{ x: 0.71, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, curve, { boxShadow }]} />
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
      <LinearGradient colors={["#FFF9EC", "#F8EAD3", "#D9C6A8"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.box}>
        <LinearGradient colors={["#A3B99B", "#C2D3B6", "#8DA887"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.ribbon} />
      </LinearGradient>
      <LinearGradient colors={["#FFFDF2", "#F9ECD8", "#DFCBB0"]} style={s.lid}>
        <LinearGradient colors={["#A3B99B", "#C2D3B6", "#8DA887"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.ribbon} />
      </LinearGradient>
      <LinearGradient colors={["#C2D3B6", "#8DA887"]} style={s.knot} />
    </View>
  );
}

const s = StyleSheet.create({
  shape: { position: "absolute", borderCurve: "continuous", ...raised(2, { offsetX: 0, offsetY: 8, blurRadius: 20, color: "rgba(68,76,54,0.13)" }) },
  gift: { width: 92, height: 110, alignItems: "center", justifyContent: "flex-end" },
  box: { width: 76, height: 65, borderRadius: 15, borderCurve: "continuous", alignItems: "center", ...raised(3, { offsetX: 5, offsetY: 10, blurRadius: 12, color: "rgba(56,65,43,0.20)" }) },
  lid: { position: "absolute", bottom: 48, width: 86, height: 22, borderRadius: 12, borderCurve: "continuous", alignItems: "center", ...raised(4, { offsetX: 0, offsetY: 5, blurRadius: 7, color: "#947E5E2B" }) },
  knot: { position: "absolute", bottom: 68, width: 17, height: 12, borderRadius: 6, elevation: 4 },
  ribbon: { width: 18, height: "100%", backgroundColor: "#8FA98A" },
  loopLeft: { position: "absolute", width: 37, height: 24, top: 17, left: 10, borderWidth: 8, borderColor: "#A2B89B", borderRadius: 19, transform: [{ rotate: "30deg" }] },
  loopRight: { position: "absolute", width: 37, height: 24, top: 17, right: 10, borderWidth: 8, borderColor: "#A2B89B", borderRadius: 19, transform: [{ rotate: "-30deg" }] },
});
