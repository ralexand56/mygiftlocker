import { Stack } from "expo-router";
import { type ComponentRef, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Keyboard, Platform, ScrollView, View, type KeyboardEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ErrorText } from "./ui";
import { ClayFace } from "./ClayArt";
import { colors, shadow } from "@/lib/theme";

/** Native header actions stay reachable even when the keyboard covers a modal. */
export function FormHeader({ title, label, onPress, busy, disabled, error }: {
  title: string;
  label?: string;
  onPress: () => void;
  busy: boolean;
  disabled?: boolean;
  error: string | null;
}) {
  const insets = useSafeAreaInsets();
  // Keep native toolbar items stable while typing, but submit the latest form values.
  const submit = useRef(onPress);
  useLayoutEffect(() => { submit.current = onPress; }, [onPress]);
  const options = useMemo(() => {
    const action = label ? (
      <Button small title={label} busy={busy} disabled={disabled} onPress={() => submit.current()} />
    ) : null;
    return {
      title,
      headerTitleAlign: "center" as const,
      headerRight: () => action,
      // Match Cancel on iOS without adding a second glass pill around the clay button.
      unstable_headerRightItems: () => action
        ? [{ type: "custom" as const, element: action, hidesSharedBackground: true }]
        : [],
    };
  }, [title, label, busy, disabled]);
  return (
    <>
      <Stack.Screen options={options} />
      {error && (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ paddingLeft: insets.left + 16, paddingRight: insets.right + 16, paddingBottom: 8, backgroundColor: colors.cream }}>
          <ErrorText>{error}</ErrorText>
        </View>
      )}
    </>
  );
}

/** Scrollable modal body. Keep fields and optional import controls above the keyboard. */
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
        contentContainerStyle={{ padding: 16, paddingBottom: 24 + (footer || height ? 0 : insets.bottom), gap: 12, maxWidth: 640, width: "100%", alignSelf: "center" }}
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
