/**
 * Reads names and birthdays from the phone's contacts. Nothing here leaves the phone.
 *
 * Uses expo-contacts' legacy API on purpose: on Android the new one fails the whole list when a
 * single contact has a malformed date.
 */
import { cleanContactBirthday, parseContactDate, type ContactBirthday } from "@mgl/core";
import * as Contacts from "expo-contacts/legacy";
import { Platform } from "react-native";

/** Android also returns the dates as stored; expo-contacts leaves that out of its types. */
type RawDates = { rawDates?: { type?: string; value?: string }[] };

export type ContactAccess = "all" | "limited" | "denied";

/** Asks for access (the system prompt shows only once). `limited`: iOS, only contacts they chose. */
export async function askForContacts(): Promise<ContactAccess> {
  const p = await Contacts.requestPermissionsAsync();
  if (!p.granted) return "denied";
  return p.accessPrivileges === "limited" ? "limited" : "all";
}

/** iOS 18+, limited access: the system sheet for sharing more contacts with the app. */
export const chooseMoreContacts = () => Contacts.presentAccessPickerAsync();

export async function readContactBirthdays(): Promise<ContactBirthday[]> {
  const fields = [Contacts.Fields.Name, Contacts.Fields.FirstName, Contacts.Fields.LastName, Contacts.Fields.Birthday];
  const { data } = await Contacts.getContactsAsync({ fields });
  return data.flatMap((c) => {
    // Android: read the stored text, because the parsed date turns a yearless Feb 29 into Mar 1.
    const raw = Platform.OS === "android" ? (c as RawDates).rawDates?.find((d) => d.type === "birthday")?.value : undefined;
    const b = c.birthday;
    const birthday = raw ? parseContactDate(raw) : b && cleanContactBirthday({ month: b.month + 1, day: b.day, year: b.year });
    const name = c.name || [c.firstName, c.lastName].filter(Boolean).join(" ");
    return name && birthday ? [{ name, birthday }] : [];
  });
}
