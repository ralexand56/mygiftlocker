/**
 * linkPreview: the title, photo and price of a page someone saves to their gallery.
 *
 * The page is fetched here, not in the app, so it works for every site and the app never
 * loads a stranger's page. Because this function fetches whatever link it's given, every
 * connection is checked at connect time (custom DNS lookup), so it can only ever reach public
 * internet addresses: never this Lambda's own runtime API (127.0.0.1), AWS metadata
 * (169.254.x), or a private network, even through a redirect or a DNS record that changes.
 */
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import zlib from "node:zlib";
import { linkHost, normalizeLink, parseLinkPreview, siteFromHost, stripTracking, titleFromLink, type LinkPreview } from "@mgl/core";

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 6_000;
const MAX_REDIRECTS = 4;

/** True for loopback, private, link-local, carrier-grade NAT, multicast and other non-public addresses. */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number) as [number, number];
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (v === 6) {
    const s = ip.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(s);
    if (mapped) return isPrivateAddress(mapped[1]!);
    return s === "::" || s === "::1" || /^f[cd]/.test(s) || /^fe[89ab]/.test(s) || /^ff/.test(s) || s.startsWith("64:ff9b:") || s.startsWith("2001:db8");
  }
  return true;
}

/** A DNS lookup that refuses to hand back a non-public address. */
const publicLookup: typeof dnsLookup = ((hostname: string, options: unknown, callback: (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void) => {
  dnsLookup(hostname, { ...(options as object), all: true }, (err, addresses) => {
    if (err) return callback(err, "", 0);
    const list = addresses as LookupAddress[];
    const bad = !list.length || list.some((a) => isPrivateAddress(a.address));
    if (bad) return callback(Object.assign(new Error("Address not allowed"), { code: "EBLOCKED" }), "", 0);
    if ((options as { all?: boolean })?.all) return callback(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
}) as typeof dnsLookup;

interface Fetched {
  status: number;
  location?: string;
  contentType: string;
  body: string;
}

function fetchOnce(url: URL): Promise<Fetched> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: publicLookup,
        timeout: TIMEOUT_MS,
        headers: {
          // A browser-like agent: many shops send a bare page (or nothing) to unknown clients.
          "user-agent": "Mozilla/5.0 (compatible; MyGiftLockersPreview/1.0; +https://www.mygiftlockers.com)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-language": "en-US,en;q=0.8",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : undefined;
        const contentType = String(res.headers["content-type"] ?? "");
        if ((status >= 300 && status < 400) || !/html|xml/i.test(contentType)) {
          res.resume();
          return resolve({ status, location, contentType, body: "" });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream = enc.includes("br") ? res.pipe(zlib.createBrotliDecompress()) : enc.includes("gzip") ? res.pipe(zlib.createGunzip()) : enc.includes("deflate") ? res.pipe(zlib.createInflate()) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        const done = () => resolve({ status, contentType, body: Buffer.concat(chunks).toString("utf8") });
        stream.on("data", (c: Buffer) => {
          size += c.length;
          chunks.push(c);
          // The <head> is all we need; stop once we have plenty.
          if (size >= MAX_BYTES) {
            req.destroy();
            done();
          }
        });
        stream.on("end", done);
        stream.on("error", (e) => (size ? done() : reject(e)));
      },
    );
    req.on("timeout", () => req.destroy(new Error("Timed out")));
    req.on("error", reject);
    req.end();
  });
}

const allowedUrl = (u: URL) => (u.protocol === "https:" || u.protocol === "http:") && (!u.port || u.port === "80" || u.port === "443") && !u.username && !u.password;

/** The preview for a link; when the page can't be read, a title and site made from the link itself. */
export async function linkPreview(raw: unknown): Promise<LinkPreview> {
  const link = normalizeLink(raw);
  if (!link) throw new Error("notALink");
  const start = stripTracking(link);
  const fallback: LinkPreview = { url: start, title: titleFromLink(start), site: siteFromHost(linkHost(start)) };
  let url = new URL(start);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!allowedUrl(url) || (isIP(url.hostname.replace(/^\[|\]$/g, "")) && isPrivateAddress(url.hostname.replace(/^\[|\]$/g, "")))) return fallback;
      const res = await fetchOnce(url);
      if (res.status >= 300 && res.status < 400 && res.location) {
        url = new URL(res.location, url);
        continue;
      }
      if (res.status >= 400 || !res.body) return fallback;
      // Relative image links resolve against where the page ended up; the saved link stays the one they shared.
      const p = parseLinkPreview(res.body, url.toString());
      // Some shops answer bots with a challenge page; nothing on it is about the product ("Robot check").
      const junk = !p.title || /robot|captcha|access denied|just a moment|attention required|are you a human|page not found|^404/i.test(p.title);
      if (junk) return fallback;
      return { ...p, url: start, site: p.site ?? fallback.site };
    }
  } catch {
    return fallback;
  }
  return fallback;
}
