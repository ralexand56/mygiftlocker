/**
 * Birthday import from the phone's contacts. The phone's list is read and matched on the device;
 * only the people the owner picks are saved (name, birthday, adult or child).
 */
import { isValidPartialDate, type PartialDate } from "./dates";
import type { Person } from "./people";

export interface ContactBirthday {
  name: string;
  birthday: PartialDate;
}

export interface BirthdayCandidate extends ContactBirthday {
  key: string;
  /** new: not in the locker. missing: in the locker without a birthday. done: nothing to import. */
  status: "new" | "missing" | "done";
  /** The card it matches, for "missing" and "done". */
  personId?: string;
}

/** Drops impossible dates and placeholder years (some address books write 1604 for "no year"). */
export function cleanContactBirthday(d: { month?: number; day?: number; year?: number | null }, now = new Date()): PartialDate | undefined {
  const { month, day } = d;
  if (month === undefined || day === undefined) return undefined;
  const year = d.year && d.year >= 1900 && d.year <= now.getFullYear() ? d.year : undefined;
  const out: PartialDate = { month, day, ...(year && { year }) };
  return isValidPartialDate(out) ? out : undefined;
}

/** Android's stored form: "1990-11-24", "--11-24" or "1990-11-24T00:00:00Z". */
export function parseContactDate(v: string | undefined, now = new Date()): PartialDate | undefined {
  const m = v?.trim().match(/^(?:(\d{4})|-)-(\d{2})-(\d{2})(?:$|[T ])/);
  return m ? cleanContactBirthday({ year: m[1] ? Number(m[1]) : undefined, month: Number(m[2]), day: Number(m[3]) }, now) : undefined;
}

const nameKey = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

/** Contacts with a birthday against the locker: one row per person, sorted by name. */
export function birthdayCandidates(contacts: ContactBirthday[], people: Person[]): BirthdayCandidate[] {
  const cards = new Map<string, Person[]>();
  for (const p of people) cards.set(nameKey(p.name), [...(cards.get(nameKey(p.name)) ?? []), p]);

  const rows = new Map<string, BirthdayCandidate>();
  const claimed = new Set<string>();
  for (const c of contacts) {
    const name = c.name.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!name) continue;
    const n = nameKey(name);
    const key = `${n}|${c.birthday.month}-${c.birthday.day}`;
    const before = rows.get(key);
    // The same person saved twice (iCloud and Google, say): keep the entry that knows the year.
    if (before) {
      if (!before.birthday.year && c.birthday.year) before.birthday = c.birthday;
      continue;
    }
    const same = cards.get(n) ?? [];
    // On a live linked card the person decides what they share, so it isn't filled in for them.
    const missing = same.find((p) => !p.birthday && !(p.linked && !p.linked.ended) && !claimed.has(p.id));
    // Two contacts can share a name: one fills in the card, the other can still be added as new.
    const card = missing ?? same.find((p) => !claimed.has(p.id));
    if (missing) claimed.add(missing.id);
    rows.set(key, { key, name, birthday: c.birthday, status: missing ? "missing" : card ? "done" : "new", personId: card?.id });
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Under 18 by birth year and date. Unknown years count as adults; the owner can switch each one. */
export function isChildBirthday(d: PartialDate, now = new Date()): boolean {
  if (!d.year) return false;
  const hadBirthday = now.getMonth() + 1 > d.month || (now.getMonth() + 1 === d.month && now.getDate() >= d.day);
  return now.getFullYear() - d.year - (hadBirthday ? 0 : 1) < 18;
}
