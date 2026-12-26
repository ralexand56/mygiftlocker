import { useLastNotificationResponse, clearLastNotificationResponse } from "expo-notifications";
import { router, useRootNavigationState } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, Linking, Switch, Text, View } from "react-native";
import { useT, useTr } from "@/lib/i18n";
import { notificationsAllowed, scheduleReminders, turnOffReminders, turnOnReminders, usePhoneReminders } from "@/lib/reminders";
import { useLocker } from "@/lib/store";
import { colors } from "@/lib/theme";
import { ClayFace } from "./ClayArt";
import { Button, Card, ErrorText, Icon, SectionTitle, styles } from "./ui";

/** Mounted once: keeps the phone's reminders in step with the locker, and opens the card when one is tapped. */
export function ReminderSync() {
  const { people, error } = useLocker();
  const choice = usePhoneReminders();
  const tr = useTr();
  const ready = !!useRootNavigationState()?.key;
  const tapped = useLastNotificationResponse();

  useEffect(() => {
    // After a failed load the list may be empty or old: keep what's already planned.
    if (choice !== "on" || !people || error) return;
    const plan = () => void scheduleReminders(people, tr);
    const timer = setTimeout(plan, 800); // an import adds people one by one
    const sub = AppState.addEventListener("change", (s) => s === "active" && plan());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [people, error, choice, tr]);

  useEffect(() => {
    if (!ready || !tapped) return;
    const id = tapped.notification.request.content.data?.personId;
    clearLastNotificationResponse();
    if (typeof id === "string") router.push({ pathname: "/person/[id]", params: { id } });
  }, [ready, tapped]);

  return null;
}

/** Offered once there's a birthday to remind about; the system prompt comes only after "Remind me". */
export function ReminderPrompt() {
  const t = useT("phoneReminders");
  const tr = useTr();
  const { people } = useLocker();
  const choice = usePhoneReminders();
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (choice !== null || !people?.some((p) => p.birthday || p.anniversary)) return null;
  const yes = async () => {
    setBusy(true);
    setFailed(false);
    try {
      setDenied(!(await turnOnReminders(tr)));
    } catch (e) {
      console.warn("[reminders]", e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ backgroundColor: colors.butter, borderRadius: 23, borderCurve: "continuous", padding: 16, gap: 10 }}>
      <ClayFace tone="butter" radius={23} depth={5} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Icon name="bell" size={18} color={colors.plum} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.strong}>{t("promptTitle")}</Text>
          <Text style={[styles.body, { fontSize: 14 }]}>{denied ? t("denied") : t("promptBody")}</Text>
        </View>
      </View>
      <ErrorText>{failed && t("failed")}</ErrorText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {denied ? <Button small title={t("openSettings")} onPress={() => void Linking.openSettings()} /> : <Button small title={t("yes")} busy={busy} onPress={yes} />}
        <Button small variant="ghost" title={t("notNow")} onPress={() => void turnOffReminders()} />
      </View>
    </View>
  );
}

/** The switch in Settings. */
export function PhoneReminderSettings() {
  const t = useT("phoneReminders");
  const tr = useTr();
  const choice = usePhoneReminders();
  const [allowed, setAllowed] = useState(true);
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // They may come back from the phone's settings with the permission changed.
    const check = () => void notificationsAllowed().then(setAllowed, () => {});
    check();
    const sub = AppState.addEventListener("change", (s) => s === "active" && check());
    return () => sub.remove();
  }, []);
  const on = choice === "on" && allowed;
  const blocked = !allowed && (tried || choice === "on");
  return (
    <Card style={{ gap: 6 }}>
      <SectionTitle icon="bell">{t("title")}</SectionTitle>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text style={[styles.body, { flex: 1, fontSize: 14 }]}>{blocked ? t("denied") : on ? t("on") : t("off")}</Text>
        <Switch
          value={on}
          disabled={choice === undefined}
          trackColor={{ true: colors.rose }}
          thumbColor={colors.white}
          accessibilityLabel={t("switchLabel")}
          onValueChange={async (next) => {
            setFailed(false);
            try {
              if (!next) return await turnOffReminders();
              const ok = await turnOnReminders(tr);
              setAllowed(ok);
              setTried(true);
            } catch (e) {
              console.warn("[reminders]", e);
              setFailed(true);
            }
          }}
        />
      </View>
      {blocked && <Button small variant="soft" title={t("openSettings")} style={{ alignSelf: "flex-start" }} onPress={() => void Linking.openSettings()} />}
      <ErrorText>{failed && t("failed")}</ErrorText>
    </Card>
  );
}
