/** The My Gift Lockers mark (same drawing as the website's LogoMark): a gift-locker whose bow forms the "M". */
import { useEffect, useId } from "react";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

export function LogoMark({ size = 48 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Defs>
        <LinearGradient id={`${id}body`} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor="#e2f0e8" />
          <Stop offset="28%" stopColor="#b1d1c5" />
          <Stop offset="82%" stopColor="#94b8ac" />
          <Stop offset="100%" stopColor="#72998b" />
        </LinearGradient>
        <LinearGradient id={`${id}lid`} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor="#fffaf0" />
          <Stop offset="28%" stopColor="#f9e6d1" />
          <Stop offset="82%" stopColor="#efd2b4" />
          <Stop offset="100%" stopColor="#cfa989" />
        </LinearGradient>
        <LinearGradient id={`${id}ribbon`} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor="#c6d6ac" />
          <Stop offset="28%" stopColor="#96b78b" />
          <Stop offset="82%" stopColor="#759a72" />
          <Stop offset="100%" stopColor="#50765b" />
        </LinearGradient>
        <LinearGradient id={`${id}knot`} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor="#dce7c4" />
          <Stop offset="28%" stopColor="#aec697" />
          <Stop offset="82%" stopColor="#89a77a" />
          <Stop offset="100%" stopColor="#53785e" />
        </LinearGradient>
      </Defs>
      <Rect x="7" y="27" width="50" height="34" rx="10" fill="#507864" />
      <Rect x="7" y="26" width="50" height="33.5" rx="10" fill={`url(#${id}body)`} />
      <Rect x="27" y="30" width="10" height="30" rx="2" fill="#53765d" />
      <Rect x="27" y="30" width="9" height="29.5" rx="2" fill={`url(#${id}ribbon)`} />
      <Path d="M13.5 41h8M13.5 46h8M13.5 51h8" stroke="#d8e7db" strokeWidth="2.7" strokeLinecap="round" />
      <Path d="M13.5 40h8M13.5 45h8M13.5 50h8" stroke="#507869" strokeWidth="2.7" strokeLinecap="round" />
      <Path d="M44.5 45.5a4 4 0 1 1 4 0l1.5 6h-7z" fill="#355548" />
      <Path d="M32 22C26 1 12 2 13 12Q14 22 32 22ZM32 22C38 1 52 2 51 12Q50 22 32 22Z" stroke="#486c51" strokeWidth="7" strokeLinejoin="round" />
      <Path d="M32 21C26 0 12 1 13 11Q14 21 32 21ZM32 21C38 0 52 1 51 11Q50 21 32 21Z" stroke={`url(#${id}ribbon)`} strokeWidth="6" strokeLinejoin="round" />
      <Rect x="6" y="22" width="52" height="13" rx="6" fill="#496a52" fillOpacity="0.35" />
      <Rect x="4" y="20" width="56" height="13" rx="6" fill="#bb977d" />
      <Rect x="4" y="19" width="56" height="12.5" rx="6" fill={`url(#${id}lid)`} />
      <Rect x="26" y="19" width="12" height="14" rx="2" fill={`url(#${id}knot)`} />
      <Circle cx="32" cy="19" r="6" fill="#547657" />
      <Circle cx="32" cy="18" r="5.5" fill={`url(#${id}knot)`} />
    </Svg>
  );
}

/** The mark with a gentle wiggle and bob, for loading states. */
export function BusyMark({ size = 56 }: { size?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withSequence(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 800, easing: Easing.inOut(Easing.quad) })), -1);
  }, [t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -5 * t.value }, { rotate: `${8 * Math.sin(t.value * Math.PI * 2)}deg` }, { scale: 1 + 0.06 * t.value }],
  }));
  return (
    <Animated.View style={style}>
      <LogoMark size={size} />
    </Animated.View>
  );
}
