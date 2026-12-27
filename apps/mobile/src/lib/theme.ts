import { Platform, type BoxShadowValue } from "react-native";

// The clay palette: warm porcelain, eucalyptus, sea glass and soft peach.
// Legacy token names remain aliases where possible so existing screens keep
// their semantic roles (roseDeep is intentionally still used for errors).
export const colors = {
  cream: "#F9EFE2",
  blush: "#DDE6D1",
  rose: "#486952",
  roseDeep: "#A43F42",
  peach: "#F1CCB4",
  lavender: "#CFDED8",
  plum: "#416B65",
  ink: "#292D28",
  inkSoft: "#575E55",
  mint: "#D4E3D1",
  butter: "#F9E5B7",
  sky: "#B7D7D6",
  shell: "#EAD9C8",
  white: "#FFFCF7",
  surface: "#FCF3E7",
  sage: "#B9CBAE",
  aqua: "#A7C8C7",
  edge: "#E4D7C7",
  outline: "#DED3C5",
};

export const fonts = {
  display: "Fraunces_600SemiBold",
  body: "Nunito_400Regular",
  bold: "Nunito_700Bold",
  black: "Nunito_800ExtraBold",
};

// Outset shadows live on the container so the clipped gradient cannot cut them off.
// Android 9 supports outset shadows, Android 10 adds inset shadows.
const androidApi = Platform.OS === "android" ? Number(Platform.Version) : Infinity;

export function raised(elevation: number, ...boxShadow: BoxShadowValue[]) {
  return androidApi < 28 ? { elevation } : { boxShadow };
}

export function inset(...layers: BoxShadowValue[]) {
  return androidApi < 29 ? [] : layers.map(layer => ({ ...layer, inset: true }));
}

export const shadow = raised(4,
  { offsetX: 0, offsetY: 3, blurRadius: 5, color: "rgba(101,81,61,0.08)" },
  { offsetX: 0, offsetY: 14, blurRadius: 24, spreadDistance: -8, color: "rgba(101,81,61,0.27)" },
);
export const controlShadow = raised(2,
  { offsetX: 0, offsetY: 5, blurRadius: 10, spreadDistance: -3, color: "rgba(101,81,61,0.22)" },
);
export const primaryShadow = raised(3,
  { offsetX: 0, offsetY: 8, blurRadius: 14, spreadDistance: -4, color: "rgba(56,87,64,0.32)" },
);
export const avatarShadow = raised(2,
  ...inset(
    { offsetX: 3, offsetY: 4, blurRadius: 7, color: "rgba(255,250,239,0.45)" },
    { offsetX: -3, offsetY: -5, blurRadius: 8, color: "rgba(71,69,48,0.13)" },
  ),
  { offsetX: 2, offsetY: 6, blurRadius: 9, spreadDistance: -3, color: "rgba(101,81,61,0.23)" },
);
export const recessed = androidApi < 29
  ? { borderWidth: 1, borderColor: colors.edge }
  : { boxShadow: [
      ...inset({ offsetX: 2, offsetY: 3, blurRadius: 7, color: "rgba(101,81,61,0.12)" }),
      { offsetX: 0, offsetY: 2, blurRadius: 3, color: "rgba(255,251,242,0.6)" },
    ] };

/** Clay surfaces rely on soft shadows rather than a continuous bright outline. */
export const clayEdge = {
  borderWidth: 0,
};

/** Spring configs shared across screens so motion feels consistent. */
export const springs = {
  gentle: { damping: 22, stiffness: 120, mass: 1 },
  snappy: { damping: 25, stiffness: 320, mass: 0.8 },
};
