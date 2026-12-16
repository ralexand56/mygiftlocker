/**
 * Reminders on this phone: local notifications the phone shows by itself (no push server).
 * They're planned from the locker (planPhoneReminders) each time it loads or changes, and this
 * phone's on/off choice is kept on the phone. The reminder emails are separate.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { planPhoneReminders, type Person, type Tr } from "@mgl/core";
import * as Notifications from "expo-notifications";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

const KEY = "mgl:phoneReminders";
const CHANNEL = "reminders";

/** undefined while loading; null until they've chosen. */
let choice: "on" | "off" | null | undefined;
const listeners = new Set<() => void>();
const setChoice = (c: typeof choice) => {
  choice = c;
  listeners.forEach((l) => l());
};
void AsyncStorage.getItem(KEY)
  .catch(() => null)
  .then((v) => choice === undefined && setChoice(v === "on" || v === "off" ? v : null));

export function usePhoneReminders(): typeof choice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => choice,
  );
}

// Show them while the app is open too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function save(c: "on" | "off") {
  setChoice(c);
  await AsyncStorage.setItem(KEY, c).catch(() => {});
}

export const notificationsAllowed = async () => (await Notifications.getPermissionsAsync()).granted;

/** Asks for permission and turns them on. False when the phone doesn't allow notifications. */
export async function turnOnReminders(t: Tr): Promise<boolean> {
  // Android 13+ only shows its permission prompt once a channel exists.
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync(CHANNEL, { name: t("phoneReminders.channel"), importance: Notifications.AndroidImportance.DEFAULT });
  const { granted } = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  if (granted) await save("on");
  return granted;
}

export async function turnOffReminders(): Promise<void> {
  await save("off");
  await clearReminders();
}

// One at a time, and only the latest plan: overlapping runs could leave duplicates.
let queue: Promise<void> = Promise.resolve();
let latest = 0;
const enqueue = (job: () => Promise<void>) => (queue = queue.then(job).catch((e) => console.warn("[reminders]", e)));

/** Removes what's waiting (signing out, switched off). */
export function clearReminders(): Promise<void> {
  latest++;
  return enqueue(() => Notifications.cancelAllScheduledNotificationsAsync());
}

/** Replaces what's waiting with a fresh plan. */
export function scheduleReminders(people: Person[], t: Tr): Promise<void> {
  const run = ++latest;
  return enqueue(async () => {
    if (run !== latest || choice !== "on" || !(await notificationsAllowed())) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of planPhoneReminders(people, new Date(), t)) {
      if (run !== latest) return; // a newer plan (or a sign-out) is next in line
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, data: r.personId ? { personId: r.personId } : {} },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
      });
    }
  });
}
