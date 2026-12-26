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

export const shadow = {
  shadowColor: "#65513D",
  shadowOpacity: 0.23,
  shadowRadius: 13,
  shadowOffset: { width: 0, height: 7 },
  elevation: 4,
};

/** Clay surfaces rely on soft shadows rather than a continuous bright outline. */
export const clayEdge = {
  borderWidth: 0,
};

/** Spring configs shared across screens so motion feels consistent. */
export const springs = {
  gentle: { damping: 22, stiffness: 120, mass: 1 },
  snappy: { damping: 25, stiffness: 320, mass: 0.8 },
};
