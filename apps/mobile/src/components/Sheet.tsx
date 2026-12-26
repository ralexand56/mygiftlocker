import { type ComponentRef, useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, LayoutAnimation, Platform, ScrollView, View, type KeyboardEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClayFace } from "./ClayArt";
import { colors, shadow } from "@/lib/theme";

/**
 * Body of a modal screen: a scrolling form with a footer bar (Save) that stays above the keyboard.
 * Modals are presented outside the root view, so they apply the side insets themselves (the folded
 * iPhone Duo's camera strip on the right edge).
 *
 * KeyboardAvoidingView measures itself inside the sheet but the keyboard in screen coordinates, so in
 * an iOS sheet it lifts too little and Save ends up under the keyboard (worst on the Duo's short
 * screens). Here the sheet's real position on screen is measured and it's lifted by exactly the
 * part the keyboard covers.
 */
export function Sheet({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const covered = useKeyboardOverlap();
  return (
    <View ref={covered.ref} style={{ flex: 1, backgroundColor: colors.cream, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: covered.height }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12, maxWidth: 640, width: "100%", alignSelf: "center" }}
      >
        {children}
      </ScrollView>
      {footer && (
        // With the keyboard up, the home-indicator inset is under the keyboard: don't add it again.
        <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: (covered.height ? 0 : insets.bottom) + 10, maxWidth: 640, width: "100%", alignSelf: "center" }}>
          <View style={[{ backgroundColor: colors.surface, borderRadius: 28, borderCurve: "continuous", padding: 9, gap: 4 }, shadow]}>
            <ClayFace radius={28} depth={4} />
            {footer}
          </View>
        </View>
      )}
    </View>
  );
}

/** How much of this view the keyboard covers, in points (0 when it's down). */
function useKeyboardOverlap() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = (e: KeyboardEvent) => {
      const top = e.endCoordinates.screenY;
      ref.current?.measureInWindow((_x, y, _w, h) => {
        // The lift is padding inside this view, so its frame (and bottom edge) never moves.
        const bottom = y + h;
        if (e.duration) LayoutAnimation.configureNext(LayoutAnimation.create(e.duration, LayoutAnimation.Types.keyboard, "opacity"));
        setHeight(Math.max(0, bottom - top));
      });
    };
    const hide = (e: KeyboardEvent) => {
      if (e.duration) LayoutAnimation.configureNext(LayoutAnimation.create(e.duration, LayoutAnimation.Types.keyboard, "opacity"));
      setHeight(0);
    };
    const ios = Platform.OS === "ios";
    const subs = [
      Keyboard.addListener(ios ? "keyboardWillChangeFrame" : "keyboardDidShow", show),
      Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", hide),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return { ref, height };
}
