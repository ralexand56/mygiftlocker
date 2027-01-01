// Backend + polyfills first: Amplify needs crypto.getRandomValues before anything else loads.
import "@/lib/amplify";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold
} from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useReducedMotion } from "react-native-reanimated";
import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { ClayFace } from "@/components/ClayArt";
import { Button, Icon } from "@/components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ReminderSync } from "@/components/PhoneReminders";
import { ShareHandler } from "@/components/ShareHandler";
import { ShareIntentProvider } from "expo-share-intent";
import { loadLocale, useT } from "@/lib/i18n";
import { colors, fonts, controlShadow } from "@/lib/theme";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold
  });
  const [localeLoaded, setLocaleLoaded] = useState(false);
  const t = useT();
  const reducedMotion = useReducedMotion();
  // Side insets apply to every screen: the folded iPhone Duo's cover screen keeps its camera and
  // status icons in a strip down the right edge (84 pt), and landscape iPhones have side notches.
  const insets = useSafeAreaInsets();
  useEffect(() => {
    void loadLocale().finally(() => setLocaleLoaded(true));
  }, []);
  if (!fontsLoaded || !localeLoaded) return null;
  // Sheets get a clay Cancel button top left. On iOS 26 a plain headerLeft sits on a flat glass pill,
  // so it goes in as a custom item with that shared background hidden.
  const cancel = {
    headerLeft: () => <CancelButton />,
    unstable_headerLeftItems: () => [
      {
        type: "custom" as const,
        element: <CancelButton />,
        hidesSharedBackground: true
      }
    ]
  };

  return (
    <ShareIntentProvider>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.cream,
          paddingLeft: insets.left,
          paddingRight: insets.right
        }}
      >
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.cream },
            headerTitleStyle: { fontFamily: fonts.display, color: colors.ink },
            headerBackButtonDisplayMode: "minimal",
            headerTintColor: colors.ink,
            contentStyle: { backgroundColor: colors.cream }
          }}
        >
          <Stack.Screen
            name="index"
            options={{ title: t("locker.title"), headerShown: false }}
          />
          <Stack.Screen
            name="person/[id]"
            options={{
              title: "",
              animation: reducedMotion ? "none" : "fade_from_bottom",
              headerTransparent: true,
              headerStyle: { backgroundColor: "transparent" },
              // iOS draws its own round glass back button; Android's bare arrow would float over the
              // text when scrolling, so it gets a round white button like iOS.
              ...(Platform.OS === "android" && {
                headerBackVisible: false,
                headerLeft: () => <RoundBack />
              })
            }}
          />
          <Stack.Screen
            name="person/edit"
            options={{
              ...cancel,
              title: t("common.edit"),
              presentation: "modal"
            }}
          />
          <Stack.Screen
            name="person/new"
            options={{
              ...cancel,
              title: t("addPerson.title"),
              presentation: "modal"
            }}
          />
          <Stack.Screen
            name="person/import"
            options={{
              ...cancel,
              title: t("importBirthdays.title"),
              presentation: "modal"
            }}
          />
          <Stack.Screen
            name="me"
            options={{
              ...cancel,
              title: t("myProfile.title"),
              presentation: "modal"
            }}
          />
          <Stack.Screen
            name="settings"
            options={{ title: t("app.settings.title") }}
          />
          <Stack.Screen
            name="sign-in"
            options={{ headerShown: false, presentation: "modal" }}
          />
          <Stack.Screen
            name="auth"
            options={{ headerShown: false, animation: "fade" }}
          />
          <Stack.Screen
            name="join/[token]"
            options={{ headerShown: false, presentation: "fullScreenModal" }}
          />
          <Stack.Screen
            name="gifts/[id]"
            options={{
              ...cancel,
              title: t("gifts.eyebrow"),
              presentation: "modal",
              animation: reducedMotion ? "none" : "fade_from_bottom"
            }}
          />
          <Stack.Screen
            name="invite"
            options={{
              ...cancel,
              title: t("inviteBuilder.title"),
              presentation: "modal"
            }}
          />
          <Stack.Screen
            name="picks"
            options={{
              headerShown: false,
              presentation: "modal",
              contentStyle: { backgroundColor: colors.cream }
            }}
          />
          <Stack.Screen
            name="connect-code"
            options={{
              headerShown: false,
              presentation: "modal",
              contentStyle: { backgroundColor: colors.cream }
            }}
          />
          <Stack.Screen
            name="gallery"
            options={{
              headerShown: false,
              presentation: "modal",
              contentStyle: { backgroundColor: colors.cream }
            }}
          />
          <Stack.Screen
            name="connect/[id]"
            options={{ ...cancel, title: "", presentation: "modal" }}
          />
          <Stack.Screen
            name="exchange/index"
            options={{ title: t("common.giftExchange") }}
          />
          <Stack.Screen name="exchange/[id]" options={{ title: "" }} />
        </Stack>
        <ReminderSync />
        <ShareHandler />
      </View>
    </ShareIntentProvider>
  );
}

function RoundBack() {
  const t = useT();
  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={t("common.back")}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.7 : 1
        },
        controlShadow
      ]}
    >
      <ClayFace radius={20} depth={3} />
      <Icon name="chevron.left" size={20} color={colors.ink} />
    </Pressable>
  );
}

/** Top-left way out of every sheet (iOS's swipe-down isn't obvious, and Android has no swipe).
 * Sheets with unsaved edits ask before closing: see useDiscardGuard. */
function CancelButton() {
  const t = useT();
  // A second tap while the sheet is already closing (or a sheet opened by a link with nothing under
  // it) has nothing to go back to: fall back to the locker instead of an unhandled GO_BACK.
  return (
    <Button
      small
      variant="soft"
      title={t("common.cancel")}
      onPress={() =>
        router.canGoBack() ? router.back() : router.dismissTo("/")
      }
    />
  );
}
