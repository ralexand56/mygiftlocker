import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { colors } from "@/lib/theme";

const lighting = {
  porcelain: { rim: ["#FAF0E2", "#F2E5D5", "#D5BEA4"], face: ["#FDF5E9", "#FAEFE1", "#EDDDC9"] },
  butter: { rim: ["#FAEAC3", "#EBD7A6", "#C8A96E"], face: ["#FFF0CC", "#F7E5B8", "#EBD3A0"] },
  mint: { rim: ["#DAE4D2", "#C6D7C0", "#92AA91"], face: ["#E0EAD8", "#D3E2CE", "#BDD0B7"] },
  aqua: { rim: ["#BFDAD7", "#A8C8C4", "#779E9A"], face: ["#C3DDDA", "#AFD0CB", "#96B9B5"] },
  peach: { rim: ["#F6D9C0", "#ECC5AB", "#CF9C81"], face: ["#F8DDC8", "#F0CEB7", "#E4BCA2"] },
  sage: { rim: ["#CFDBC1", "#B8C9AC", "#8DA282"], face: ["#DBE4CC", "#C3D2B6", "#A9BE9E"] },
  primary: { rim: ["#617B59", "#4B6747", "#304B38"], face: ["#577554", "#486952", "#3D5B45"] },
  teal: { rim: ["#648981", "#416B65", "#2D4D46"], face: ["#547D74", "#416B65", "#345850"] },
  danger: { rim: ["#BC6665", "#A43F42", "#783331"], face: ["#B34E50", "#A43F42", "#8C3437"] },
} as const;

export type ClayTone = keyof typeof lighting;

/** A softly rounded surface lit from the upper left. The inset face rolls into
 * a darker lower edge; no white stroke. Render before content in a solid,
 * rounded parent (with its own external shadow). */
export function ClayFace({ tone = "porcelain", radius = 28, depth = 4 }: { tone?: ClayTone; radius?: number; depth?: number }) {
  const { rim, face } = lighting[tone];
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { borderRadius: radius, borderCurve: "continuous", overflow: "hidden" }]}>
      <LinearGradient colors={rim} locations={[0, 0.45, 1]} start={{ x: 0.1, y: 0 }} end={{ x: 0.85, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={face} locations={[0, 0.48, 1]} start={{ x: 0.04, y: 0 }} end={{ x: 0.84, y: 1 }} style={{ position: "absolute", top: 1, left: 1, right: depth * 0.6, bottom: depth, borderRadius: Math.max(0, radius - depth), borderCurve: "continuous" }} />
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
