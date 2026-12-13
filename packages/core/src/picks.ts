/**
 * Picks: products the site owner likes and showcases (the shelf at the bottom of the locker,
 * the /picks page, and "picks for <name>" on a person's card). Curated by hand in the admin
 * page; links get the site's affiliate tags when they're set up.
 */
import type { AffiliateConfig } from "./giftIdeas";
import { normalizeLink } from "./links";
import type { Person } from "./people";

export interface GiftPick {
  id: string;
  title: string;
  brand?: string;
  /** In `currency` (default USD). */
  price?: number;
  currency?: string;
  /** The product page. */
  url: string;
  /** An https image URL, or a storage path ("picks/…") uploaded from the admin page. */
  image?: string;
  /** Why it's a favorite, in the owner's words. Shown on the card. */
  note?: string;
  /** Free-form, lower case ("coffee", "for her", "under 50"). Matched against people's favorites. */
  tags: string[];
  /** A short ribbon: "Ships by Dec 20", "New", "Bestseller". */
  badge?: string;
  /** Shown first, and in the shelf's peek bar. */
  featured?: boolean;
  sortOrder?: number;
  /** Hidden picks stay in the admin list only. */
  active: boolean;
}

export const MAX_PICK_TAGS = 12;

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Lower-case, de-duplicated tags from "Coffee, for her ,  coffee" or an array. */
export function cleanPickTags(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(",") : [];
  const out = raw.map((t) => clip(t, 30).toLocaleLowerCase()).filter(Boolean);
  return [...new Set(out)].slice(0, MAX_PICK_TAGS);
}

/** Ad and campaign tracking (Facebook, Google, Microsoft, TikTok, email tools) that shouldn't ride along on our links. */
const TRACKING_PARAM = /^(utm_\w+|tw_\w+|nb_\w+|nbt|trybe|irclickid|irgwc|epik|_branch_match_id|fbclid|gclid|gbraid|wbraid|dclid|msclkid|ttclid|twclid|igshid|li_fat_id|mc_cid|mc_eid|_hsenc|_hsmkt|hsCtaTracking|yclid|campaign_id|ad_id|adset_id|ad_name|adset_name|campaign_name|placement|site_source_name|srsltid|ref_src)$/i;

/** The link without tracking parameters (and with "&amp;" pasted from HTML turned back into "&"). */
export function stripTracking(url: string): string {
  const fixed = url.replace(/&amp;/g, "&");
  let u: URL;
  try {
    u = new URL(fixed);
  } catch {
    return fixed;
  }
  for (const k of [...u.searchParams.keys()]) if (TRACKING_PARAM.test(k)) u.searchParams.delete(k);
  return u.toString();
}

/** A pick as entered in the admin page, checked; null when the title or link is missing or invalid. */
export function cleanPick(input: unknown): Omit<GiftPick, "id"> | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const title = clip(o.title, 120);
  const link = normalizeLink(o.url);
  if (!title || !link) return null;
  const url = stripTracking(link);
  const price = typeof o.price === "number" && Number.isFinite(o.price) && o.price >= 0 ? Math.round(o.price * 100) / 100 : undefined;
  const image = typeof o.image === "string" && (/^picks\/[\w./-]+$/.test(o.image) || /^https:\/\//.test(o.image)) ? o.image.replace(/&amp;/g, "&").slice(0, 500) : undefined;
  return {
    title,
    brand: clip(o.brand, 60) || undefined,
    price,
    currency: /^[A-Z]{3}$/.test(String(o.currency ?? "")) ? String(o.currency) : undefined,
    url,
    image,
    note: clip(o.note, 400) || undefined,
    tags: cleanPickTags(o.tags),
    badge: clip(o.badge, 30) || undefined,
    featured: o.featured === true,
    sortOrder: typeof o.sortOrder === "number" && Number.isFinite(o.sortOrder) ? Math.round(o.sortOrder) : undefined,
    active: o.active !== false,
  };
}

const isAmazon = (host: string) => /(^|\.)amazon\.[a-z.]+$/.test(host);

/**
 * The link to send people to: Amazon links carry the Associates tag, other stores go through
 * Sovrn (or Skimlinks) when those are set up. Anything else is left as it is.
 */
export function pickShopUrl(link: string, affiliate: AffiliateConfig = {}): string {
  const url = stripTracking(link);
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (isAmazon(u.hostname)) {
    if (affiliate.amazonTag) u.searchParams.set("tag", affiliate.amazonTag);
    return u.toString();
  }
  if (affiliate.sovrnKey) return `https://redirect.viglink.com/?key=${encodeURIComponent(affiliate.sovrnKey)}&u=${encodeURIComponent(url)}`;
  if (affiliate.skimlinksId) return `https://go.skimresources.com/?id=${encodeURIComponent(affiliate.skimlinksId)}&url=${encodeURIComponent(url)}`;
  return url;
}

/** "$49" / "$49.99" / "49,99 €", in the viewer's language. */
export function formatPickPrice(p: GiftPick, locale = "en"): string | null {
  if (p.price === undefined) return null;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: p.currency ?? "USD",
      minimumFractionDigits: Number.isInteger(p.price) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(p.price);
  } catch {
    return `$${p.price}`;
  }
}

/** Featured first, then the admin's order, then newest-looking (title as a tiebreaker). */
export function sortPicks(picks: GiftPick[]): GiftPick[] {
  return [...picks].sort(
    (a, b) => Number(!!b.featured) - Number(!!a.featured) || (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.title.localeCompare(b.title),
  );
}

const words = (s: string) =>
  s
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2);

/** Ignored when matching: they say who it's for, not what they like. */
const KID_TAGS = new Set(["kids", "for kids", "kid", "children", "child", "baby", "toddler", "toddlers", "for kids and teens"]);

/** Tagged for children ("kids", "children", "baby"…): shown on children's cards, never adults'. */
export function isKidsPick(p: Pick<GiftPick, "tags">): boolean {
  return p.tags.some((t) => KID_TAGS.has(t));
}

const GENERIC = new Set(["for", "her", "him", "gift", "gifts", "the", "and", "under", "over", "kids", "men", "women"]);

/**
 * Picks that fit what we know someone loves (their likes, teams, colors and wishes), best first.
 * Adults: picks that share at least one meaningful word with their favorites. Children: picks
 * tagged for kids ("kids", "children", "baby"…), best match to their favorites first. Kids' picks
 * never show for adults.
 */
export function picksFor(person: Pick<Person, "kind" | "favorites" | "sizes">, picks: GiftPick[], limit = 3): GiftPick[] {
  const child = person.kind === "child";
  const f = person.favorites ?? {};
  const theirs = new Set(words([f.likes, f.teams, ...(f.colors ?? []), ...(f.wishes ?? [])].filter(Boolean).join(" ")).filter((w) => !GENERIC.has(w)));
  if (!child && !theirs.size) return [];
  const avoid = new Set(words(f.avoid ?? ""));
  const scored = picks
    .filter((p) => p.active && isKidsPick(p) === child)
    .map((p) => {
      const mine = new Set([...p.tags.flatMap(words), ...words(p.title)].filter((w) => !GENERIC.has(w)));
      let score = 0;
      for (const w of mine) {
        if (avoid.has(w)) return { p, score: -1 };
        if (theirs.has(w) || theirs.has(w.replace(/s$/, "")) || theirs.has(`${w}s`)) score++;
      }
      // Every kids' pick suits a child; matching their favorites ranks it higher.
      if (child) score += 0.5;
      // Who it's for: a small nudge, never a match by itself.
      if (score && person.sizes?.fit === "womens" && p.tags.includes("for her")) score += 0.5;
      if (score && person.sizes?.fit === "mens" && p.tags.includes("for him")) score += 0.5;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || Number(!!b.p.featured) - Number(!!a.p.featured));
  return scored.slice(0, limit).map((x) => x.p);
}

/**
 * Sample picks for demo mode (no backend) and local development. No photos: the cards fall
 * back to their gradient artwork.
 */
export const DEMO_PICKS: GiftPick[] = [
  {
    id: "demo-pick-1",
    title: "Cast-iron pour-over kettle",
    brand: "Fellow",
    price: 165,
    url: "https://www.amazon.com/s?k=fellow+stagg+kettle",
    note: "The one thing on my counter everyone asks about. Makes Sunday coffee feel like an event.",
    tags: ["coffee", "kitchen", "for him", "for her"],
    badge: "Our favorite",
    featured: true,
    sortOrder: 1,
    active: true,
  },
  {
    id: "demo-pick-2",
    title: "Cashmere travel wrap",
    brand: "Quince",
    price: 99,
    url: "https://www.quince.com/women/cashmere",
    note: "Softer than it has any right to be at this price. I've given three.",
    tags: ["travel", "style", "for her", "cozy"],
    badge: "Under $100",
    featured: true,
    active: true,
  },
  {
    id: "demo-pick-3",
    title: "Hardcover garden journal",
    brand: "Leuchtturm1917",
    price: 32,
    url: "https://www.amazon.com/s?k=garden+journal",
    note: "For the plant person who has every tool already.",
    tags: ["garden", "gardening", "plants", "books"],
    active: true,
  },
  {
    id: "demo-pick-4",
    title: "Noise-cancelling earbuds",
    brand: "Sony",
    price: 278,
    url: "https://www.amazon.com/s?k=sony+wf-1000xm5",
    note: "Flights, commutes, open offices. The gift people use every single day.",
    tags: ["tech", "music", "travel", "for him"],
    badge: "Ships by Dec 20",
    active: true,
  },
  {
    id: "demo-pick-5",
    title: "Hand-poured candle trio",
    brand: "Boy Smells",
    price: 54,
    url: "https://www.amazon.com/s?k=boy+smells+candle",
    note: "Pretty enough to leave out, and it doesn't smell like a mall.",
    tags: ["home", "candles", "cozy", "under 100"],
    active: true,
  },
  {
    id: "demo-pick-6",
    title: "Trail running vest",
    brand: "Salomon",
    price: 140,
    url: "https://www.amazon.com/s?k=salomon+running+vest",
    note: "For the friend training for something. Fits everything, bounces nothing.",
    tags: ["running", "fitness", "outdoors", "hiking"],
    active: true,
  },
];

/** A soft gradient per pick (stable by id) for cards without a photo, and behind photos while they load. */
const GRADIENTS: [string, string][] = [
  ["#2b1d3f", "#e9779f"],
  ["#1f2a44", "#8fb8ff"],
  ["#3b2414", "#f2b880"],
  ["#13302a", "#7fd1b0"],
  ["#3a1630", "#c79bff"],
  ["#2c2c2c", "#f4d35e"],
];
export function pickGradient(id: string): [string, string] {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length]!;
}
