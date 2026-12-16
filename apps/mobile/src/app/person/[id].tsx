import { useHeaderHeight } from "@react-navigation/elements";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PersonDetail } from "@/components/PersonDetail";
import { styles } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { colors } from "@/lib/theme";
import { useLayout } from "@/lib/layout";
import { useUser } from "@/lib/auth";
import { useLocker, usePerson } from "@/lib/store";

/** A person, full screen. When the window becomes wide (Duo unfolded), hand over to the two-pane locker. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePerson(id);
  const user = useUser();
  const loading = useLocker().people === undefined && user !== null;
  const { split, width } = useLayout();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const t = useT("editPerson");

  useEffect(() => {
    if (split && id) router.dismissTo({ pathname: "/", params: { id } });
  }, [split, id]);

  // Android has no blur behind the status bar (iOS adds one), so once the page scrolls a solid
  // strip keeps the text from running under the clock.
  const [scrolled, setScrolled] = useState(false);
  const android = Platform.OS === "android";
  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
        scrollEventThrottle={32}
        onScroll={android ? (e) => setScrolled(e.nativeEvent.contentOffset.y > 24) : undefined}
      >
        {p ? (
          <PersonDetail person={p} paneWidth={Math.min(width, 640)} topInset={headerHeight} onRemoved={() => router.back()} />
        ) : loading ? (
          <ActivityIndicator style={{ marginTop: headerHeight + 60 }} color={colors.rose} />
        ) : (
          <View style={{ padding: 30, paddingTop: headerHeight + 30 }}>
            <Text style={styles.body}>{t("notFound")}</Text>
          </View>
        )}
      </ScrollView>
      {android && scrolled && <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.cream }} />}
    </>
  );
}
