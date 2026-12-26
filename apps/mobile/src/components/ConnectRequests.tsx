/** "Ana wants to connect": requests sent to my email address, at the top of the locker. */
import { declineConnectRequest, listConnectRequests, type ConnectRequest } from "@mgl/data";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { ClayFace } from "./ClayArt";
import { Button, Icon, styles } from "@/components/ui";
import { backendEnabled } from "@/lib/amplify";
import { useT } from "@/lib/i18n";
import { colors, shadow } from "@/lib/theme";

export function ConnectRequests({ sub }: { sub: string | undefined }) {
  const t = useT("connectRequests");
  const [requests, setRequests] = useState<ConnectRequest[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (!backendEnabled || !sub) return;
    listConnectRequests().then(setRequests, () => {});
  }, [sub]);

  const decline = async (r: ConnectRequest) => {
    setBusy(r.id);
    try {
      await declineConnectRequest(r.id);
      setRequests((all) => all.filter((x) => x.id !== r.id));
    } finally {
      setBusy(null);
    }
  };

  if (!requests.length) return null;
  return (
    <View style={{ gap: 10 }}>
      {requests.map((r) => {
        const first = r.fromName.split(" ")[0]!;
        return (
          <Animated.View
            key={r.id}
            entering={FadeInDown.springify().damping(18)}
            exiting={FadeOut}
            layout={LinearTransition}
            style={[{ backgroundColor: colors.surface, borderRadius: 24, borderCurve: "continuous", padding: 16, gap: 10 }, shadow, { shadowOpacity: 0.16 }]}
          >
            <ClayFace radius={24} depth={5} />
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.blush, alignItems: "center", justifyContent: "center" }}>
                <ClayFace tone="mint" radius={14} depth={3} />
                <Icon name="link" size={20} color={colors.plum} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.strong}>{t("wants", { name: r.fromName })}</Text>
                <Text style={[styles.body, { fontSize: 13 }]}>{r.twoWay ? t("bodyTwoWay", { name: first }) : t("body", { name: first })}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button small title={t("review")} onPress={() => router.push({ pathname: "/connect/[id]", params: { id: r.id } })} style={{ flex: 1 }} />
              <Button small variant="ghost" title={t("decline")} busy={busy === r.id} onPress={() => decline(r)} />
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}
