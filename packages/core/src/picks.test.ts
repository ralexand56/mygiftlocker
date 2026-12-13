import { describe, expect, it } from "vitest";
import { buildConnectEmail, stripTracking, cleanPick, cleanPickTags, combinedShares, DEFAULT_SHARES, DEMO_PICKS, formatPickPrice, isEmailish, pickShopUrl, picksFor, profileGaps, sortPicks, createTr } from "./index";
import { CORE_CATALOGS } from "./catalogs";

describe("picks", () => {
  it("tags Amazon links and wraps other stores", () => {
    expect(pickShopUrl("https://www.amazon.com/dp/B0ABC?th=1", { amazonTag: "x-20" })).toBe("https://www.amazon.com/dp/B0ABC?th=1&tag=x-20");
    expect(pickShopUrl("https://www.amazon.com/dp/B0ABC?tag=old-20", { amazonTag: "x-20" })).toContain("tag=x-20");
    expect(pickShopUrl("https://quince.com/a", { amazonTag: "x-20", sovrnKey: "k" })).toBe("https://redirect.viglink.com/?key=k&u=https%3A%2F%2Fquince.com%2Fa");
    expect(pickShopUrl("https://quince.com/a", {})).toBe("https://quince.com/a");
  });

  it("strips ad tracking from links", () => {
    const fb = "https://prints10.com/products/9455031812342?fbclid=PAd&utm_source=facebook&utm_medium=paid&campaign_id=1&ad_id=2&utm_id=3&variant=7";
    expect(stripTracking(fb)).toBe("https://prints10.com/products/9455031812342?variant=7");
    expect(stripTracking("https://x.com/a?gclid=1")).toBe("https://x.com/a");
    expect(stripTracking("https://www.magicstory.com/?trybe=1&tw_source=ig&tw_adid=2&nbt=nb:fb&nb_placement=x&nb_expid_meta=3")).toBe("https://www.magicstory.com/");
    expect(stripTracking("https://x.com/a.jpg?v=1&amp;width=900")).toBe("https://x.com/a.jpg?v=1&width=900");
    expect(pickShopUrl(fb, {})).toBe("https://prints10.com/products/9455031812342?variant=7");
    expect(cleanPick({ title: "Sign", url: fb, image: "https://x.com/a.jpg?v=1&amp;w=2" })).toMatchObject({ url: "https://prints10.com/products/9455031812342?variant=7", image: "https://x.com/a.jpg?v=1&w=2" });
  });

  it("cleans what the admin types", () => {
    expect(cleanPick({ title: " Kettle ", url: "amazon.com/dp/1", price: 49.999, tags: "Coffee, coffee , For Her" })).toMatchObject({
      title: "Kettle",
      url: "https://amazon.com/dp/1",
      price: 50,
      tags: ["coffee", "for her"],
      active: true,
    });
    expect(cleanPick({ title: "", url: "https://x.com" })).toBeNull();
    expect(cleanPick({ title: "A", url: "not a link" })).toBeNull();
    expect(cleanPick({ title: "A", url: "https://x.com", image: "javascript:alert(1)" })?.image).toBeUndefined();
    expect(cleanPickTags(["A", "a", " b "])).toEqual(["a", "b"]);
  });

  it("formats prices and sorts featured first", () => {
    expect(formatPickPrice({ ...DEMO_PICKS[0]!, price: 49 })).toBe("$49");
    expect(formatPickPrice({ ...DEMO_PICKS[0]!, price: undefined })).toBeNull();
    expect(sortPicks(DEMO_PICKS)[0]!.featured).toBe(true);
  });

  it("matches picks to what someone loves, skipping what they avoid and children", () => {
    const coffee = { kind: "adult" as const, sizes: {}, favorites: { likes: "Single-origin coffee, cycling" } };
    expect(picksFor(coffee, DEMO_PICKS).map((p) => p.id)).toEqual(["demo-pick-1"]);
    expect(picksFor({ ...coffee, favorites: { likes: "coffee", avoid: "kitchen gadgets" } }, DEMO_PICKS)).toEqual([]);
    expect(picksFor({ ...coffee, kind: "child" }, DEMO_PICKS)).toEqual([]);
    const book = { ...DEMO_PICKS[0]!, id: "book", title: "Storybook starring your child", tags: ["kids", "books", "bedtime"] };
    const kid = { kind: "child" as const, sizes: {}, favorites: {} };
    expect(picksFor(kid, [...DEMO_PICKS, book]).map((p) => p.id)).toEqual(["book"]);
    expect(picksFor({ ...kid, favorites: { avoid: "books" } }, [book])).toEqual([]);
    expect(picksFor({ kind: "adult", sizes: {}, favorites: { likes: "books, bedtime stories" } }, [book])).toEqual([]);
    expect(picksFor({ kind: "adult", sizes: {}, favorites: {} }, DEMO_PICKS)).toEqual([]);
    expect(picksFor({ kind: "adult", sizes: {}, favorites: { likes: "gardens" } }, DEMO_PICKS)[0]!.id).toBe("demo-pick-3");
  });
});

describe("profile gaps", () => {
  it("lists only what's missing from shared sections", () => {
    expect(profileGaps(null)).toEqual(["top", "pants", "shoe", "ring", "birthday", "likes", "wishes"]);
    const full = { sizes: { top: "M", waist: 32, shoe: 10, ring: 9 }, birthday: { month: 1, day: 2 }, favorites: { likes: "tea", wishes: ["socks"] } };
    expect(profileGaps(full)).toEqual([]);
    expect(profileGaps({ sizes: {} }, { ...DEFAULT_SHARES, sizes: false, dates: false, favorites: false, address: true })).toEqual(["address"]);
  });
  it("combines what different connections see", () => {
    expect(combinedShares([{ ...DEFAULT_SHARES, address: false }, { ...DEFAULT_SHARES, sizes: false, address: true }]).address).toBe(true);
  });
  it("checks email addresses", () => {
    expect(isEmailish("ana@example.com")).toBe(true);
    expect(isEmailish("ana@example")).toBe(false);
    expect(isEmailish("ana example.com")).toBe(false);
  });
});

describe("connect email", () => {
  it("is escaped and translated", () => {
    const m = buildConnectEmail({ fromName: "Rico <b>A</b>", url: "https://x/connect/1", twoWay: true, t: createTr("es", CORE_CATALOGS.es) });
    expect(m.subject).toContain("quiere conectar");
    expect(m.html).not.toContain("<b>A</b>");
    expect(m.text).toContain("https://x/connect/1");
  });
});
