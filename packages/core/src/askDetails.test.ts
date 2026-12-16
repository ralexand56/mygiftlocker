import { describe, expect, it } from "vitest";
import { askMessage, askSections, lacksDetails, mergeAnswers } from "./askDetails";
import type { Person } from "./people";

const card = (more: Partial<Person> = {}): Person => ({ id: "a", name: "Anna Haro", kind: "adult", color: "#fff", sizes: {}, updatedAt: "", ...more });

describe("ask for sizes and wishes", () => {
  it("offers it only for adults without sizes or wishes", () => {
    expect(lacksDetails(card())).toBe(true);
    expect(lacksDetails(card({ sizes: { fit: "womens" }, favorites: { likes: "", wishes: [] } }))).toBe(true);
    expect(lacksDetails(card({ sizes: { top: "M" } }))).toBe(false);
    expect(lacksDetails(card({ favorites: { wishes: ["Kettle"] } }))).toBe(false);
    expect(lacksDetails(card({ kind: "child" }))).toBe(false);
    expect(lacksDetails(card({ linked: { connectionId: "x" } }))).toBe(false);
    expect(lacksDetails(card({ linked: { connectionId: "x", ended: true } }))).toBe(true);
  });

  it("doesn't ask again for a birthday the card already has", () => {
    expect(askSections({ birthday: { month: 8, day: 29 } }).dates).toBe(false);
    expect(askSections({}).dates).toBe(true);
  });

  it("writes the message with their first name and the link", () => {
    const m = askMessage("Anna Haro", "https://x.test/join/1");
    expect(m).toContain("Hi Anna!");
    expect(m).toContain("https://x.test/join/1");
  });

  it("fills the card without clearing what was skipped", () => {
    const before = card({ sizes: { fit: "womens", ring: 6 }, birthday: { month: 8, day: 29, year: 1985 }, favorites: { avoid: "Candles" } });
    expect(mergeAnswers(before, { sizes: { fit: "womens", top: "M", notes: "" }, favorites: { likes: "Tea", wishes: [], colors: [] } })).toEqual({
      sizes: { fit: "womens", ring: 6, top: "M" },
      favorites: { avoid: "Candles", likes: "Tea" },
    });
    expect(mergeAnswers(before, { sizes: {}, favorites: {} })).toEqual({});
  });

  it("drops old sizes when they pick a different section", () => {
    expect(mergeAnswers(card({ sizes: { fit: "mens", waist: 34 } }), { sizes: { fit: "womens", dress: "4" } }).sizes).toEqual({ fit: "womens", dress: "4" });
  });

  it("keeps a known birth year when they leave it out", () => {
    const before = card({ birthday: { month: 8, day: 29, year: 1985 } });
    expect(mergeAnswers(before, { birthday: { month: 8, day: 29 } }).birthday).toEqual({ month: 8, day: 29, year: 1985 });
    expect(mergeAnswers(before, { birthday: { month: 9, day: 1 } }).birthday).toEqual({ month: 9, day: 1 });
  });
});
