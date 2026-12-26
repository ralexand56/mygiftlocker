import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import { photosEnabled } from "@/lib/amplify";
import { changeAvatar, useUser } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { colors, shadow } from "@/lib/theme";
import { ClayIcon, Icon, ProfilePhoto, tap } from "./ui";

export function PhotoEditor() {
  const user = useUser();
  const t = useT("myProfile");
  const [busy, setBusy] = useState(false);
  const photo = (
    <ProfilePhoto uri={user?.picture} size={66}>
      <ClayIcon name="person" tone="porcelain" size={66} />
    </ProfilePhoto>
  );
  if (!user || !photosEnabled) return photo;
  return (
    <Pressable
      accessibilityLabel={t("changePhoto")}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={async () => {
        tap();
        setBusy(true);
        try {
          await changeAvatar(user.sub);
        } catch {
          Alert.alert(t("photoError"));
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      {photo}
      <View style={[shadow, { position: "absolute", bottom: -2, right: -2, borderRadius: 14, width: 28, height: 28, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" }]}>
        {busy ? <ActivityIndicator size="small" color={colors.white} /> : <Icon name="pencil" color={colors.white} size={15} />}
      </View>
    </Pressable>
  );
}
