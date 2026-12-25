import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { colors } from "@/lib/theme";

/** Decorative only: native gradients and rounded shapes, never an interactive overlay. */
export function ClayShapes({ variant = "aqua" }: { variant?: "aqua" | "sage" | "peach" }) {
  const main = variant === "sage" ? colors.sage : variant === "peach" ? colors.peach : colors.aqua;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeInRight.duration(550).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: main, right: -60, top: -108, width: 240, height: 218, borderRadius: 90, transform: [{ rotate: "-28deg" }] }]} />
      <Animated.View entering={FadeInDown.duration(650).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: colors.peach, right: -45, bottom: -115, width: 202, height: 186, borderRadius: 82, transform: [{ rotate: "-24deg" }] }]} />
      <Animated.View entering={FadeInDown.duration(750).reduceMotion(ReduceMotion.System)} style={[s.shape, { backgroundColor: colors.mint, left: -47, bottom: -114, width: 190, height: 166, borderRadius: 72, transform: [{ rotate: "26deg" }] }]} />
    </View>
  );
}

/** Small sculptural wrapped gift, built from native views rather than an emoji. */
export function ClayGift() {
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={s.gift}>
      <View style={s.loopLeft} />
      <View style={s.loopRight} />
      <LinearGradient colors={["#FFF9ED", "#E7D2BC"]} style={s.box}>
        <View style={s.ribbon} />
      </LinearGradient>
      <LinearGradient colors={["#FFFDF1", "#EBD8BF"]} style={s.lid}>
        <View style={s.ribbon} />
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  shape: { position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.42)", shadowColor: "#5E5544", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.15, shadowRadius: 8 },
  gift: { width: 92, height: 110, alignItems: "center", justifyContent: "flex-end" },
  box: { width: 76, height: 65, borderRadius: 12, overflow: "hidden", alignItems: "center", elevation: 3 },
  lid: { position: "absolute", bottom: 48, width: 86, height: 22, borderRadius: 8, overflow: "hidden", alignItems: "center", elevation: 4 },
  ribbon: { width: 18, height: "100%", backgroundColor: "#8FA98A", borderLeftWidth: 1, borderLeftColor: "#C5D2B9" },
  loopLeft: { position: "absolute", width: 37, height: 24, top: 17, left: 10, borderWidth: 8, borderColor: "#8FA98A", borderRadius: 19, transform: [{ rotate: "30deg" }] },
  loopRight: { position: "absolute", width: 37, height: 24, top: 17, right: 10, borderWidth: 8, borderColor: "#8FA98A", borderRadius: 19, transform: [{ rotate: "-30deg" }] },
});
