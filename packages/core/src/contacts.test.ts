import { describe, expect, it } from "vitest";
import { birthdayCandidates, cleanContactBirthday, isChildBirthday, parseContactDate } from "./contacts";
import type { Person } from "./people";

const now = new Date(2026, 11, 16);
const card = (id: string, name: string, more: Partial<Person> = {}): Person => ({ id, name, kind: "adult", color: "#fff", sizes: {}, updatedAt: "", ...more });

describe("contact birthdays", () => {
  it("drops placeholder and future years but keeps the day", () => {
    expect(cleanContactBirthday({ month: 11, day: 24, year: 1604 }, now)).toEqual({ month: 11, day: 24 });
    expect(cleanContactBirthday({ month: 11, day: 24, year: 2099 }, now)).toEqual({ month: 11, day: 24 });
    expect(cleanContactBirthday({ month: 11, day: 24, year: 1990 }, now)).toEqual({ month: 11, day: 24, year: 1990 });
  });

  it("rejects impossible or partial dates", () => {
    expect(cleanContactBirthday({ month: 2, day: 30 })).toBeUndefined();
    expect(cleanContactBirthday({ month: 2 })).toBeUndefined();
  });

  it("reads Android's date strings, including Feb 29 without a year", () => {
    expect(parseContactDate("--02-29", now)).toEqual({ month: 2, day: 29 });
    expect(parseContactDate("1990-11-24", now)).toEqual({ month: 11, day: 24, year: 1990 });
    expect(parseContactDate("1990-11-24T00:00:00Z", now)).toEqual({ month: 11, day: 24, year: 1990 });
    expect(parseContactDate("24/11/1990", now)).toBeUndefined();
    expect(parseContactDate(undefined, now)).toBeUndefined();
  });

  it("matches the locker by name, ignoring case and spacing", () => {
    const people = [
      card("a", "Maya Chen", { birthday: { month: 3, day: 14 } }),
      card("b", "James Okafor"),
      card("c", "Lee Park", { linked: { connectionId: "x" } }),
    ];
    const birthday = { month: 3, day: 14 };
    const rows = birthdayCandidates(["maya  chen", "James Okafor", "Lee Park", "Ana Ruiz", " "].map((name) => ({ name, birthday })), people);
    expect(rows.map((r) => [r.name, r.status, r.personId])).toEqual([
      ["Ana Ruiz", "new", undefined],
      ["James Okafor", "missing", "b"],
      ["Lee Park", "done", "c"],
      ["maya chen", "done", "a"],
    ]);
  });

  it("merges the same person saved twice, keeping the year", () => {
    const rows = birthdayCandidates(
      [
        { name: "Ana Ruiz", birthday: { month: 5, day: 1 } },
        { name: "ana ruiz", birthday: { month: 5, day: 1, year: 1988 } },
      ],
      [],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.birthday.year).toBe(1988);
  });

  it("lets only one of two same-named contacts fill in a card", () => {
    const rows = birthdayCandidates(
      [
        { name: "James Okafor", birthday: { month: 5, day: 1 } },
        { name: "James Okafor", birthday: { month: 8, day: 2 } },
        { name: "James Okafor", birthday: { month: 5, day: 1, year: 1990 } },
      ],
      [card("b", "James Okafor")],
    );
    expect(rows.map((r) => [r.birthday, r.status])).toEqual([
      [{ month: 5, day: 1, year: 1990 }, "missing"],
      [{ month: 8, day: 2 }, "new"],
    ]);
  });

  it("guesses children only from a known birth year", () => {
    expect(isChildBirthday({ month: 12, day: 17, year: 2008 }, now)).toBe(true);
    expect(isChildBirthday({ month: 12, day: 16, year: 2008 }, now)).toBe(false);
    expect(isChildBirthday({ month: 12, day: 16 }, now)).toBe(false);
  });
});
