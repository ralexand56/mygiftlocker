import { useNavigation, usePreventRemove } from "expo-router";
import { useRef } from "react";
import { Alert } from "react-native";
import { useT } from "@/lib/i18n";

/**
 * Asks "Discard changes?" before a sheet closes with unsaved edits: Cancel in the header, the iOS
 * swipe-down and Android's back button all go through here. Call the returned `allowLeave()` right
 * before closing after a successful save, so saving never asks.
 */
export function useDiscardGuard(dirty: boolean) {
  const navigation = useNavigation();
  const t = useT("common");
  const allowed = useRef(false);
  usePreventRemove(dirty, ({ data }) => {
    if (allowed.current) return navigation.dispatch(data.action);
    Alert.alert(t("discardTitle"), t("discardBody"), [
      { text: t("keepEditing"), style: "cancel" },
      { text: t("discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });
  return () => {
    allowed.current = true;
  };
}
