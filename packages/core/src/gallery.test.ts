import { describe, expect, it } from "vitest";
import { addToGallery, linkFromShare, cleanGallery, cleanGalleryItem, DEFAULT_SHARES, MAX_GALLERY_ITEMS, parseLinkPreview, sharedGallery, siteFromHost, syncedFields, titleFromLink } from "./index";

const item = (over: Record<string, unknown> = {}) => ({ id: "g1", url: "https://www.etsy.com/listing/1/blue-linen-shirt", title: "Blue linen shirt", visibility: "people", addedAt: "2026-12-30T10:00:00.000Z", ...over });

describe("gallery", () => {
  it("cleans items: strips tracking, drops Amazon and http images, fills in title and site", () => {
    const g = cleanGalleryItem(item({ url: "https://shop.example.com/p/cozy-wool-socks?utm_source=ig&color=red", title: "", image: "http://x.com/a.jpg" }))!;
    expect(g.url).toBe("https://shop.example.com/p/cozy-wool-socks?color=red");
    expect(g.title).toBe("Cozy wool socks");
    expect(g.site).toBe("Example");
    expect(g.image).toBeUndefined();
    expect(cleanGalleryItem(item({ image: "https://m.media-amazon.com/images/I/x.jpg" }))!.image).toBeUndefined();
    expect(cleanGalleryItem(item({ image: "https://i.etsystatic.com/x.jpg" }))!.image).toBe("https://i.etsystatic.com/x.jpg");
    expect(cleanGalleryItem(item({ url: "javascript:alert(1)" }))).toBeNull();
    expect(cleanGalleryItem(item({ visibility: "anyone" }))!.visibility).toBe("people");
  });

  it("keeps one per link, newest first, capped", () => {
    const many = Array.from({ length: 60 }, (_, i) => item({ id: `g${i}`, url: `https://a.com/${i}`, addedAt: new Date(2026, 0, 1, 0, i).toISOString() }));
    const g = cleanGallery([...many, item({ id: "dup", url: "https://a.com/59" })]);
    expect(g).toHaveLength(MAX_GALLERY_ITEMS);
    expect(g[0]!.url).toBe("https://a.com/59");
    expect(addToGallery(g, { url: "https://a.com/1", title: "Again", visibility: "me" })[0]!.title).toBe("Again");
  });

  it("shares only items marked for their people", () => {
    const gallery = cleanGallery([item(), item({ id: "g2", url: "https://b.com/x", visibility: "me" })]);
    expect(sharedGallery(gallery).map((g) => g.id)).toEqual(["g1"]);
    expect(syncedFields({ sizes: {}, gallery }, DEFAULT_SHARES).gallery!.map((g) => g.id)).toEqual(["g1"]);
    expect(syncedFields({ sizes: {}, gallery }, { ...DEFAULT_SHARES, favorites: false }).gallery).toBeUndefined();
  });

  it("names sites and titles from links", () => {
    expect(siteFromHost("www.etsy.com")).toBe("Etsy");
    expect(siteFromHost("shop.example.co.uk")).toBe("Example");
    expect(titleFromLink("https://www.amazon.com/dp/B0ABC")).toBe("Amazon");
  });

  it("reads Open Graph, JSON-LD and <title>", () => {
    const html = `<html><head><title>Ignored &amp; more</title>
      <meta property="og:title" content="Linen &amp; Wool Throw">
      <meta property="og:image" content="/img/throw.jpg">
      <meta property="og:site_name" content="Quince">
      <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Product","name":"x","offers":{"price":"89.00","priceCurrency":"usd"}}]}</script>
      </head></html>`;
    expect(parseLinkPreview(html, "https://www.quince.com/home/throw")).toEqual({
      url: "https://www.quince.com/home/throw",
      title: "Linen & Wool Throw",
      image: "https://www.quince.com/img/throw.jpg",
      site: "Quince",
      price: 89,
      currency: "USD",
    });
    const plain = parseLinkPreview("<title> Just a page </title>", "https://example.org/");
    expect(plain.title).toBe("Just a page");
    expect(plain.image).toBeUndefined();
    expect(parseLinkPreview(`<meta property="og:image" content="https://m.media-amazon.com/i.jpg">`, "https://www.amazon.com/dp/B0").image).toBeUndefined();
  });
});

describe("linkFromShare", () => {
  it("prefers the page address the other app sent", () => {
    expect(linkFromShare("https://quince.com/a", "see https://other.com/b")).toBe("https://quince.com/a");
  });
  it("finds the link inside shared text and drops trailing punctuation", () => {
    expect(linkFromShare(null, "Look at this! https://www.etsy.com/listing/123/mug).")).toBe("https://www.etsy.com/listing/123/mug");
  });
  it("returns null when nothing shared is a web link", () => {
    expect(linkFromShare(null, "just some words")).toBeNull();
    expect(linkFromShare("mailto:a@b.co", null)).toBeNull();
  });
});
