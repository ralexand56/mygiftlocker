/**
 * "Ask for sizes and wishes": an invite for someone who already has a card (added by hand or
 * imported from contacts). Their answers fill in that card instead of making a second one.
 */
import type { PartialDate } from "./dates";
import { defaultT, type Tr } from "./i18n";
import type { InvitePayload } from "./invite";
import type { Person } from "./people";

type Details = Partial<Pick<Person, "sizes" | "address" | "birthday" | "anniversary" | "favorites" | "payments">>;

const filled = (v: unknown): boolean => (Array.isArray(v) ? v.some(filled) : v && typeof v === "object" ? Object.values(v).some(filled) : v !== undefined && v !== null && v !== "");
/** Only the answered fields, so a skipped question never clears what the card already has. */
const answered = <T extends object>(o: T | undefined | null): Partial<T> => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => filled(v))) as Partial<T>;

/** An adult whose card has no sizes and no wishes yet, and doesn't update from their own profile. */
export function lacksDetails(p: Person): boolean {
  if (p.kind !== "adult" || (p.linked && !p.linked.ended)) return false;
  const { fit: _fit, cut: _cut, ...sizes } = p.sizes ?? {};
  const { likes, wishes, wishlists } = p.favorites ?? {};
  return !filled(sizes) && !filled([likes, wishes, wishlists]);
}

/** Kept short so more people finish: sizes and favorites, plus dates only if the birthday is unknown. */
export function askSections(p: Pick<Person, "birthday">): InvitePayload["ask"] {
  return { sizes: true, favorites: true, dates: !p.birthday, address: false, payments: false, kids: false };
}

/** The ready-written message the owner sends themselves. */
export function askMessage(name: string, url: string, t: Tr = defaultT): string {
  return t("core.share.askDetails", { hi: t("core.share.inviteHi", { name: name.trim().split(/\s+/)[0]! }), url });
}

const mergeDate = (card: PartialDate | undefined, theirs: PartialDate | undefined) =>
  // Same day without a year: keep the year the owner already had.
  theirs && card && theirs.month === card.month && theirs.day === card.day ? { ...theirs, year: theirs.year ?? card.year } : theirs;

/** The card fields to save: their answers win, and everything they skipped is left out (unchanged). */
export function mergeAnswers(card: Details, theirs: Details): Details {
  const out: Details = {};
  const sizes = answered(theirs.sizes);
  if (filled(sizes)) {
    // A different section (men's, women's) makes the old numbers wrong, so don't mix them.
    const keep = card.sizes?.fit && sizes.fit && card.sizes.fit !== sizes.fit ? {} : card.sizes;
    out.sizes = { ...keep, ...sizes };
  }
  const favorites = answered(theirs.favorites);
  if (filled(favorites)) out.favorites = { ...card.favorites, ...favorites };
  if (filled(theirs.payments)) out.payments = { ...card.payments, ...answered(theirs.payments) };
  if (theirs.address) out.address = theirs.address;
  if (theirs.birthday) out.birthday = mergeDate(card.birthday, theirs.birthday);
  if (theirs.anniversary) out.anniversary = mergeDate(card.anniversary, theirs.anniversary);
  return out;
}
