/**
 * "Ask for sizes and wishes": opens the share sheet with a ready-written message, so the owner
 * sends it themselves, one person at a time (App Store rule 5.1.2: never message contacts in bulk).
 */
import { askMessage, lacksDetails, type Person } from "@mgl/core";
import { useState } from "react";
import { Share, Text, View } from "react-native";
import { backendEnabled } from "@/lib/amplify";
import { useUser } from "@/lib/auth";
import { useT, useTr } from "@/lib/i18n";
import { askLink } from "@/lib/store";
import { colors } from "@/lib/theme";
import { ClayFace } from "./ClayArt";
import { Button, ErrorText, Icon, styles } from "./ui";

export function AskButton({ person: p, title }: { person: Person; title: string }) {
  const t = useT("askDetails");
  const tr = useTr();
  const user = useUser();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const [failed, setFailed] = useState(false);
  const ask = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const url = await askLink(user, p);
      setBusy(false);
      const r = await Share.share({ message: askMessage(p.name, url, tr) });
      if (r.action === Share.sharedAction) setAsked(true);
    } catch (e) {
      console.warn("[ask] failed", e);
      setBusy(false);
      setFailed(true);
    }
  };
  return (
    <View style={{ alignItems: "flex-start", flexShrink: 1 }}>
      <Button small variant={asked ? "soft" : "primary"} icon={asked ? "checkmark" : "paperplane"} title={asked ? t("asked") : title} busy={busy} onPress={ask} />
      <ErrorText>{failed && t("failed")}</ErrorText>
    </View>
  );
}

/** On a card that has no sizes or wishes yet. */
export function AskDetails({ person: p }: { person: Person }) {
  const t = useT("askDetails");
  const user = useUser();
  if (!lacksDetails(p) || (backendEnabled && !user)) return null;
  return (
    <View style={{ backgroundColor: colors.sky, borderRadius: 24, borderCurve: "continuous", padding: 16, gap: 10 }}>
      <ClayFace tone="aqua" radius={24} depth={4} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Icon name="ruler" size={18} color={colors.plum} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.strong}>{t("title", { name: p.name.split(" ")[0]! })}</Text>
          <Text style={[styles.body, { fontSize: 14 }]}>{t("body")}</Text>
        </View>
      </View>
      <AskButton person={p} title={t("button")} />
    </View>
  );
}
