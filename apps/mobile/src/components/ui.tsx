import { initials } from "@mgl/core";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { MATERIAL } from "@/lib/icons";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Fragment, type ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, useReducedMotion, withSpring } from "react-native-reanimated";
import { clayEdge, colors, fonts, shadow, springs } from "@/lib/theme";

import { ClayFace, type ClayTone } from "./ClayArt";

export const tap = () => Haptics.selectionAsync().catch(() => {}); // no haptics on simulators

export function Icon({ name, size = 18, color = colors.ink, style }: { name: SymbolViewProps["name"]; size?: number; color?: string; style?: ViewStyle }) {
  // SF Symbols on iPhone; the matching Material Symbol on Android (see lib/icons.ts).
  const ios = typeof name === "string" ? name : name.ios;
  const android = typeof name === "string" ? MATERIAL[name] : name.android;
  if (__DEV__ && Platform.OS !== "ios" && !android) console.warn(`No Android icon for "${ios}": add it to lib/icons.ts`);
  return <SymbolView name={{ ios, android, web: android }} size={size} tintColor={color} style={[{ width: size, height: size }, style]} />;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  busy,
  icon,
  style,
  small,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "soft" | "ghost" | "gradient" | "danger";
  disabled?: boolean;
  busy?: boolean;
  icon?: SymbolViewProps["name"];
  style?: ViewStyle;
  small?: boolean;
}) {
  const scale = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bg = { primary: colors.rose, soft: colors.surface, ghost: "transparent", gradient: colors.plum, danger: colors.roseDeep }[variant];
  const fg = variant === "soft" || variant === "ghost" ? colors.ink : colors.white;
  return (
    <Animated.View style={[anim, style, (disabled || busy) && { opacity: 0.5 }]}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled || busy}
        onPressIn={() => (scale.value = reducedMotion ? 1 : withSpring(0.97, springs.snappy))}
        onPressOut={() => (scale.value = reducedMotion ? 1 : withSpring(1, springs.snappy))}
        onPress={() => {
          tap();
          onPress();
        }}
        style={[styles.btn, small && styles.btnSmall, { backgroundColor: bg }, variant !== "ghost" && [shadow, clayEdge]]}
      >
        {variant !== "ghost" && <ClayFace tone={variant === "soft" ? "porcelain" : variant === "gradient" ? "teal" : variant === "danger" ? "danger" : "primary"} radius={999} depth={3} />}
        {busy ? <ActivityIndicator color={fg} size="small" /> : icon ? <Icon name={icon} size={small ? 14 : 16} color={fg} /> : null}
        <Text style={[styles.btnText, small && { fontSize: 14 }, { color: fg }]}>
          {title}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** Pill selector; the selected chip lifts in sage. */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
  render,
  required,
}: {
  options: readonly T[];
  value?: T;
  onChange: (v: T | undefined) => void;
  render?: (v: T) => string;
  /** Tapping the selected chip keeps it selected. */
  required?: boolean;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Chip key={String(o)} label={render ? render(o) : String(o)} active={o === value} onPress={() => onChange(o === value && !required ? undefined : o)} />
      ))}
    </View>
  );
}

/** swatch: a color shown as a dot before the label (favorite colors). */
export function Chip({ label, active, onPress, swatch }: { label: string; active: boolean; onPress: () => void; swatch?: string }) {
  const reducedMotion = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    backgroundColor: reducedMotion ? (active ? colors.rose : colors.surface) : withSpring(active ? colors.rose : colors.surface, springs.snappy),
    transform: [{ scale: reducedMotion ? 1 : withSpring(active ? 1.025 : 1, springs.snappy) }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        tap();
        onPress();
      }}
    >
      <Animated.View style={[styles.chip, style, swatch ? { flexDirection: "row", alignItems: "center", gap: 7 } : null]}>
        <ClayFace tone={active ? "primary" : "porcelain"} radius={999} depth={3} />
        {swatch && <Swatch color={swatch} size={16} ring={active} />}
        <Text style={[styles.chipText, { color: active ? colors.white : colors.ink }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** A round color sample; light colors get a thin outline so they show on white. */
export function Swatch({ color, size = 18, ring }: { color: string; size?: number; ring?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: ring ? 2 : 1,
        borderColor: ring ? colors.rose : "rgba(38,34,46,0.15)",
      }}
    />
  );
}

const toneColors: Record<ClayTone, string> = {
  porcelain: colors.surface, mint: colors.mint, aqua: colors.aqua, peach: colors.peach,
  sage: colors.sage, butter: colors.butter, primary: colors.rose, teal: colors.plum, danger: colors.roseDeep,
};

export function Card({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: ClayTone }) {
  const radius = typeof style?.borderRadius === "number" ? style.borderRadius : 24;
  const face = tone ?? (!style?.backgroundColor || style.backgroundColor === colors.surface ? "porcelain" : undefined);
  return <View style={[styles.card, shadow, tone && { backgroundColor: toneColors[tone] }, style]}>{face && <ClayFace tone={face} radius={radius} depth={5} />}{children}</View>;
}

/** The same raised medallion used on the locker, sized for icons and section headings. */
export function ClayIcon({ name, tone = "mint", size = 46, color = colors.ink }: { name: SymbolViewProps["name"]; tone?: ClayTone; size?: number; color?: string }) {
  const radius = Math.round(size * 0.36);
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, borderCurve: "continuous", backgroundColor: toneColors[tone], alignItems: "center", justifyContent: "center" }, shadow, { shadowOpacity: 0.12, shadowRadius: 5, shadowOffset: { width: 1, height: 3 }, elevation: 2 }]}>
      <ClayFace tone={tone} radius={radius} depth={3} />
      <Icon name={name} size={Math.round(size * 0.45)} color={color} />
    </View>
  );
}

/** Keep the existing icon or initials underneath until the account image loads. */
export function ProfilePhoto({ uri, size, children }: { uri?: string; size: number; children: ReactNode }) {
  if (!uri) return <>{children}</>;
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {children}
      <Image
        key={uri}
        source={{ uri }}
        accessible={false}
        contentFit="cover"
        cachePolicy="memory"
        style={{ position: "absolute", width: size, height: size, borderRadius: size / 2 }}
      />
    </View>
  );
}

/** A compact, sculpted screen introduction. Text stays separate from the decoration. */
export function ClayHero({ title, body, icon, picture, tone = "aqua", children }: { title: string; picture?: string; body?: string; icon: SymbolViewProps["name"]; tone?: "aqua" | "sage" | "peach" | "mint" | "butter"; children?: ReactNode }) {
  return (
    <Card tone={tone} style={{ borderRadius: 30, gap: 12, marginBottom: 4 }}>
      <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { borderRadius: 30, borderCurve: "continuous", overflow: "hidden" }]}>
        <View style={{ position: "absolute", right: -44, top: -52, width: 144, height: 144, borderRadius: 72, backgroundColor: colors.sage }}>
          <ClayFace tone="sage" radius={72} depth={8} />
        </View>
        <View style={{ position: "absolute", right: -42, bottom: -58, width: 124, height: 112, borderRadius: 56, backgroundColor: colors.peach }}>
          <ClayFace tone="peach" radius={56} depth={7} />
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <Text style={[styles.h1, { fontSize: 28, lineHeight: 32 }]}>{title}</Text>
          {!!body && <Text style={[styles.body, { color: colors.ink }]}>{body}</Text>}
        </View>
        <ProfilePhoto uri={picture} size={66}>
          <ClayIcon name={icon} tone="porcelain" size={66} />
        </ProfilePhoto>
      </View>
      {children}
    </Card>
  );
}

export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.38, color: colors.ink }}>{initials(name)}</Text>
    </View>
  );
}

export function Tag({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.black, fontSize: 12, color: colors.inkSoft }}>{children}</Text>
    </View>
  );
}

export function SectionTitle({ icon, children }: { icon: SymbolViewProps["name"]; children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <ClayIcon name={icon} size={34} color={colors.rose} />
      <Text style={styles.eyebrow}>{children}</Text>
    </View>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      {children}
      {hint && <Text style={[styles.body, { fontSize: 13, marginTop: 6 }]}>{hint}</Text>}
    </View>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.inkSoft} {...props} style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: "top" }, props.style]} />;
}

/** Renders a message with <b>…</b> (or other) tags from the shared catalogs. */
export function Rich({ text, style, tags = {} }: { text: string; style?: TextStyle; tags?: Record<string, TextStyle> }) {
  const parts = text.split(/(<\/?\w+>)/);
  const out: ReactNode[] = [];
  let active: string | null = null;
  parts.forEach((part, i) => {
    const open = part.match(/^<(\w+)>$/);
    const close = part.match(/^<\/(\w+)>$/);
    if (open) active = open[1]!;
    else if (close) active = null;
    else if (part)
      out.push(
        active ? (
          <Text key={i} style={tags[active] ?? { fontFamily: fonts.black, color: colors.ink }}>
            {part}
          </Text>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      );
  });
  return <Text style={style}>{out}</Text>;
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <Text style={{ fontFamily: fonts.bold, color: colors.roseDeep, fontSize: 14, marginTop: 8 }}>{children}</Text>;
}

export const styles = StyleSheet.create({
  btn: { borderRadius: 999, borderCurve: "continuous", paddingHorizontal: 22, paddingVertical: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  btnSmall: { paddingHorizontal: 14, paddingVertical: 9 },
  btnText: { fontFamily: fonts.black, fontSize: 16, flexShrink: 1, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 10, minWidth: 48, alignItems: "center", ...clayEdge, ...shadow, shadowOpacity: 0.14, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  chipText: { fontFamily: fonts.black, fontSize: 15 },
  // Solid (not translucent) so iOS can compute the shadow path cheaply.
  card: { backgroundColor: colors.surface, borderRadius: 24, borderCurve: "continuous", padding: 18, ...clayEdge },
  tile: { backgroundColor: colors.surface, borderRadius: 20, borderCurve: "continuous", padding: 14, ...clayEdge, ...shadow, shadowOpacity: 0.18 },
  eyebrow: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  h1: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  h3: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 16, color: colors.inkSoft, lineHeight: 22 },
  strong: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.inkSoft, marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: "#E6D8C6", borderTopColor: "#D6C3AD", borderBottomColor: "#F2E5D5", borderRadius: 19, borderCurve: "continuous", paddingHorizontal: 16, paddingVertical: 14, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
});
