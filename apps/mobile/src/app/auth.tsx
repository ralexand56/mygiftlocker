/**
 * Return address for Google/Apple sign-in (mygiftlocker://auth?code=…). On iOS the sign-in sheet
 * hands the link straight back to Amplify, but Android also opens it as a route. Amplify finishes
 * the sign-in from the same link, so this screen just waits for it and goes to the locker.
 */
import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { ClayBackdrop, ClayFace } from "@/components/ClayArt";
import { useUser } from "@/lib/auth";
import { colors, shadow } from "@/lib/theme";

export default function AuthReturn() {
  const user = useUser();
  useEffect(() => {
    const home = () => (router.canDismiss() ? router.dismissAll() : router.replace("/"));
    if (user) return home();
    // If the sign-in was cancelled or failed, don't leave the person on a spinner.
    const t = setTimeout(home, 15000);
    return () => clearTimeout(t);
  }, [user]);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream }}>
      <ClayBackdrop />
      <View style={[{ width: 76, height: 76, borderRadius: 25, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, shadow]}>
        <ClayFace radius={25} depth={5} />
        <ActivityIndicator color={colors.plum} />
      </View>
    </View>
  );
}
