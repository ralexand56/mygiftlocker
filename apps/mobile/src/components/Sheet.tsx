import { type ComponentRef, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, Platform, ScrollView, View, type KeyboardEvent } from "react-native";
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
  const { ref, height, measure } = useKeyboardOverlap();
  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={measure}
      style={{ flex: 1, backgroundColor: colors.cream, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: height }}
    >
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12, maxWidth: 640, width: "100%", alignSelf: "center" }}
      >
        {children}
      </ScrollView>
      {footer && (
        // With the keyboard up, the home-indicator inset is under the keyboard: don't add it again.
        <View style={{ flexShrink: 0, paddingHorizontal: 12, paddingTop: 8, paddingBottom: (height ? 0 : insets.bottom) + 10, maxWidth: 640, width: "100%", alignSelf: "center" }}>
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
  const keyboard = useRef<{ top?: number; revision: number }>({ revision: 0 });

  // Measure in window coordinates after a resize as well as on keyboard changes.
  // Android may already have resized the window, leaving no overlap to lift.
  const measure = useCallback(() => {
    const frame = keyboard.current;
    const top = frame.top;
    if (top == null) return;
    const request = ++frame.revision;
    ref.current?.measureInWindow((_x, y, _w, h) => {
      // A different keyboard or a dismissal can win the race with this callback.
      if (request !== frame.revision || h <= 0) return;
      setHeight(Math.min(h, Math.max(0, y + h - top)));
    });
  }, []);

  useLayoutEffect(() => {
    const frame = keyboard.current;
    const show = (event: KeyboardEvent) => {
      frame.top = event.endCoordinates.screenY;
      measure();
    };
    const hide = () => {
      frame.top = undefined;
      ++frame.revision;
      setHeight(0);
    };
    const subs = [
      Keyboard.addListener("keyboardDidShow", show),
      Keyboard.addListener("keyboardDidHide", hide),
    ];
    if (Platform.OS === "ios") {
      // Follow the animation, then reconcile with the settled frame. Switching
      // between text and number pads can resize a keyboard without hiding it.
      const willShow = (event: KeyboardEvent) => {
        Keyboard.scheduleLayoutAnimation(event);
        show(event);
      };
      subs.push(
        Keyboard.addListener("keyboardWillShow", willShow),
        Keyboard.addListener("keyboardWillChangeFrame", willShow),
        Keyboard.addListener("keyboardWillHide", event => {
          Keyboard.scheduleLayoutAnimation(event);
          hide();
        }),
        Keyboard.addListener("keyboardDidChangeFrame", event => {
          if (frame.top != null) show(event);
        }),
      );
    }
    // The sheet can mount while a field already has focus.
    frame.top = Keyboard.metrics()?.screenY;
    measure();
    return () => {
      ++frame.revision;
      subs.forEach(sub => sub.remove());
    };
  }, [measure]);
  return { ref, height, measure };
}
