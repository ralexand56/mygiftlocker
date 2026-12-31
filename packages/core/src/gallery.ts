/**
 * Gallery: things a person has saved from the web (a product page, an Etsy listing, an
 * Instagram post), shown as a picture grid on their profile, like a board of pins.
 *
 * Each item says who sees it: "me" (only them) or "people" (also the people they're connected
 * with, under the same "favorites" share as their wishes). Only "people" items ever leave
 * their own profile (see `sharedGallery`, used by syncedFields).
 */
import { normalizeLink } from "./links";
import { stripTracking } from "./picks";

export type GalleryVisibility = "me" | "people";

export interface GalleryItem {
  id: string;
  /** The page they saved, without tracking parameters. */
  url: string;
  title: string;
  /** An https image from the page (never Amazon's: their terms don't allow it). */
  image?: string;
  /** The shop or site name ("Etsy", "Target"). */
  site?: string;
  price?: number;
  /** ISO 4217 ("USD"). */
  currency?: string;
  /** Their own words: "size M", "in green". */
  note?: string;
  visibility: GalleryVisibility;
  /** ISO time it was saved. Newest first. */
  addedAt: string;
}

/** Keeps the profile row small enough for DynamoDB and the sync to connected cards. */
export const MAX_GALLERY_ITEMS = 48;

/** What a link preview found on a page; any part may be missing. */
export interface LinkPreview {
  url: string;
  title?: string;
  image?: string;
  site?: string;
  price?: number;
  currency?: string;
}

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

const isAmazonHost = (host: string) => /(^|\.)(amazon\.[a-z.]+|amzn\.[a-z.]+|media-amazon\.com|ssl-images-amazon\.com)$/i.test(host);

/** The link's host without "www.", or "" when it isn't a web link. */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/** True for Amazon pages and Amazon's image servers. */
export function isAmazonLink(url: string): boolean {
  return isAmazonHost(linkHost(url));
}

/** An https image URL we may show, or undefined (Amazon images, data: URLs, plain http). */
export function cleanGalleryImage(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim().replace(/&amp;/g, "&");
  if (!/^https:\/\//i.test(s) || s.length > 600 || /\s/.test(s)) return undefined;
  if (isAmazonLink(s)) return undefined;
  return s;
}

/** A readable title from the link itself, for pages that won't say ("etsy.com/listing/…" → "Etsy"). */
export function titleFromLink(url: string): string {
  const host = linkHost(url);
  if (!host) return url.slice(0, 80);
  let slug = "";
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    // The longest path part with letters is usually the product's name ("blue-linen-shirt").
    slug = parts.filter((p) => /[a-z]{3}/i.test(p) && !/^(dp|p|products?|listing|item|gp|ip)$/i.test(p)).sort((a, b) => b.length - a.length)[0] ?? "";
    slug = decodeURIComponent(slug).replace(/\.(html?|php|aspx?)$/i, "").replace(/[-_+]+/g, " ").trim();
  } catch {
    slug = "";
  }
  if (slug.length >= 6 && /\s/.test(slug)) return (slug.charAt(0).toUpperCase() + slug.slice(1)).slice(0, 120);
  return siteFromHost(host);
}

const SITE_NAMES: [RegExp, string][] = [
  [/(^|\.)amazon\.|(^|\.)amzn\./i, "Amazon"],
  [/(^|\.)etsy\.com$/i, "Etsy"],
  [/(^|\.)target\.com$/i, "Target"],
  [/(^|\.)walmart\./i, "Walmart"],
  [/(^|\.)instagram\.com$/i, "Instagram"],
  [/(^|\.)pinterest\./i, "Pinterest"],
  [/(^|\.)tiktok\.com$/i, "TikTok"],
  [/(^|\.)bestbuy\./i, "Best Buy"],
  [/(^|\.)nordstrom\.com$/i, "Nordstrom"],
];

/** "shop.example.co.uk" → "Example"; known stores get their usual name. */
export function siteFromHost(host: string): string {
  for (const [re, name] of SITE_NAMES) if (re.test(host)) return name;
  const parts = host.replace(/^www\./i, "").split(".");
  const core = parts.length > 2 && parts[parts.length - 2]!.length <= 3 ? parts[parts.length - 3]! : parts[parts.length - 2] ?? parts[0]!;
  return core ? core.charAt(0).toUpperCase() + core.slice(1) : host;
}

function cleanPrice(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : undefined;
}

const cleanCurrency = (v: unknown) => (typeof v === "string" && /^[A-Z]{3}$/.test(v.trim().toUpperCase()) ? v.trim().toUpperCase() : undefined);

/** One saved item, checked; null when the link isn't a web link. */
export function cleanGalleryItem(input: unknown): GalleryItem | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const link = normalizeLink(o.url);
  if (!link) return null;
  const url = stripTracking(link);
  const id = typeof o.id === "string" && /^[\w-]{1,40}$/.test(o.id) ? o.id : `g_${Math.random().toString(36).slice(2, 10)}`;
  const addedAt = typeof o.addedAt === "string" && !Number.isNaN(Date.parse(o.addedAt)) ? new Date(o.addedAt).toISOString() : new Date().toISOString();
  return {
    id,
    url,
    title: clip(o.title, 120) || titleFromLink(url),
    image: cleanGalleryImage(o.image),
    site: clip(o.site, 40) || siteFromHost(linkHost(url)),
    price: cleanPrice(o.price),
    currency: cleanCurrency(o.currency),
    note: clip(o.note, 200) || undefined,
    visibility: o.visibility === "me" ? "me" : "people",
    addedAt,
  };
}

/** Valid items, newest first, one per link, at most MAX_GALLERY_ITEMS. */
export function cleanGallery(input: unknown): GalleryItem[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: GalleryItem[] = [];
  for (const raw of input) {
    const item = cleanGalleryItem(raw);
    if (!item || seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
  }
  return out.sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, MAX_GALLERY_ITEMS);
}

/** What connected people may see: only "people" items, without anything else changed. */
export function sharedGallery(input: unknown): GalleryItem[] {
  return cleanGallery(input).filter((i) => i.visibility === "people");
}

/** Adds (or moves to the top) an item; the list stays clean and capped. */
export function addToGallery(gallery: GalleryItem[] | undefined, item: Omit<GalleryItem, "id" | "addedAt"> & Partial<Pick<GalleryItem, "id" | "addedAt">>): GalleryItem[] {
  const next = cleanGalleryItem({ ...item, addedAt: item.addedAt ?? new Date().toISOString() });
  if (!next) return cleanGallery(gallery);
  return cleanGallery([next, ...(gallery ?? []).filter((g) => g.url !== next.url)]);
}

// ---- reading a page's preview ------------------------------------------------

const decodeEntities = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");

/** <meta property|name="key" content="…"> values, by lower-case key (first one wins). */
function metaTags(html: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const key = /\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content = /\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1];
    if (key && content !== undefined && !out.has(key)) out.set(key, decodeEntities(content).trim());
  }
  return out;
}

/** The first schema.org Product in the page's JSON-LD, if any. */
function jsonLdProduct(html: string): Record<string, unknown> | undefined {
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1]!.trim());
    } catch {
      continue;
    }
    const stack: unknown[] = [data];
    while (stack.length) {
      const node = stack.shift();
      if (Array.isArray(node)) stack.push(...node);
      else if (node && typeof node === "object") {
        const o = node as Record<string, unknown>;
        const type = o["@type"];
        if (type === "Product" || (Array.isArray(type) && type.includes("Product"))) return o;
        if (o["@graph"]) stack.push(o["@graph"]);
      }
    }
  }
  return undefined;
}

const absolute = (src: string | undefined, base: string) => {
  if (!src) return undefined;
  try {
    return new URL(src, base).toString();
  } catch {
    return undefined;
  }
};

/**
 * Title, image, site and price from a page's HTML (Open Graph, Twitter cards, schema.org
 * Product, then <title>). `url` is the page's final address, for relative image links.
 */
export function parseLinkPreview(html: string, url: string): LinkPreview {
  const head = html.slice(0, 600_000);
  const meta = metaTags(head);
  const product = jsonLdProduct(head);
  const offers = product?.offers;
  const offer = (Array.isArray(offers) ? offers[0] : offers) as Record<string, unknown> | undefined;
  const ldImage = product?.image;
  const ldImageUrl = typeof ldImage === "string" ? ldImage : Array.isArray(ldImage) ? (typeof ldImage[0] === "string" ? ldImage[0] : (ldImage[0] as { url?: string } | undefined)?.url) : (ldImage as { url?: string } | undefined)?.url;
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1];
  const title = clip(decodeEntities(meta.get("og:title") ?? meta.get("twitter:title") ?? (typeof product?.name === "string" ? product.name : undefined) ?? titleTag ?? ""), 120);
  const image = cleanGalleryImage(absolute(meta.get("og:image:secure_url") ?? meta.get("og:image") ?? meta.get("twitter:image") ?? meta.get("twitter:image:src") ?? ldImageUrl, url));
  const price = cleanPrice(meta.get("product:price:amount") ?? meta.get("og:price:amount") ?? offer?.price ?? offer?.lowPrice);
  const currency = cleanCurrency(meta.get("product:price:currency") ?? meta.get("og:price:currency") ?? offer?.priceCurrency);
  const site = clip(meta.get("og:site_name"), 40) || siteFromHost(linkHost(url));
  return { url, title: title || undefined, image, site, price, currency: price !== undefined ? currency : undefined };
}

/**
 * The link to save from something shared to the app (the share sheet): the page's address when the
 * other app sent one, else the first web address in the shared text (apps like Etsy share
 * "Look at this! https://…"). Null when there's no web link.
 */
export function linkFromShare(webUrl: string | null | undefined, text: string | null | undefined): string | null {
  for (const raw of [webUrl, ...(text?.match(/https?:\/\/[^\s<>"]+/gi) ?? [])]) {
    const url = raw?.trim().replace(/[).,!?;:'"\]]+$/, "");
    if (!url) continue;
    try {
      const u = new URL(url);
      if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    } catch {
      // not a link
    }
  }
  return null;
}
