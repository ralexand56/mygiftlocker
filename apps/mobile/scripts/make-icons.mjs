// Renders the clay gift-locker mark (packages/brand/mark-clay.svg) into the app's
// home-screen icons with headless Chrome. Run from apps/mobile: node scripts/make-icons.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const assets = resolve("assets");
const mark = readFileSync(resolve("../../packages/brand/mark-clay.svg"), "utf8");
const work = mkdtempSync(join(tmpdir(), "mgl-icons-"));

// Warm porcelain, matching the app's clay cream (theme.ts) with a soft top light.
const porcelain = "radial-gradient(120% 90% at 30% 15%, #FFF8EE 0%, #F9EFE2 55%, #F1E2CF 100%)";

// Android's themed icon is one colour: keep the silhouette, cut out the details.
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><mask id="m">
    <rect x="7" y="26" width="50" height="34" rx="10" fill="#fff"/>
    <rect x="4" y="19" width="56" height="13" rx="6" fill="#fff"/>
    <path d="M32 21C26 0 12 1 13 11Q14 21 32 21ZM32 21C38 0 52 1 51 11Q50 21 32 21Z" stroke="#fff" stroke-width="6" stroke-linejoin="round" fill="none"/>
    <circle cx="32" cy="18" r="6" fill="#fff"/>
    <path d="M7 33.5h50" stroke="#000" stroke-width="2"/>
    <path d="M13.5 40h8M13.5 45h8M13.5 50h8" stroke="#000" stroke-width="2.7" stroke-linecap="round"/>
    <path d="M44.5 45.5a4 4 0 1 1 4 0l1.5 6h-7z" fill="#000"/>
    <path d="M26 34v26M38 34v26" stroke="#000" stroke-width="1.6"/>
  </mask></defs>
  <rect width="64" height="64" fill="#000" mask="url(#m)"/>
</svg>`;

function render(name, size, { background = "transparent", art = mark, scale, dy = 0 }) {
  const box = Math.round(size * scale);
  const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:${background};display:grid;place-items:center;overflow:hidden">
    <div style="width:${box}px;height:${box}px;transform:translateY(${Math.round(size * dy)}px)">${art.replace("<svg ", `<svg width="${box}" height="${box}" `)}</div></body></html>`;
  const page = join(work, `${name}.html`);
  writeFileSync(page, html);
  execFileSync(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    "--default-background-color=00000000", `--window-size=${size},${size}`, `--screenshot=${join(assets, name)}`, `file://${page}`],
    { stdio: "ignore" });
  console.log("wrote", name);
}

// iOS: opaque square, no transparency (App Store rejects alpha). The mark sits a touch low
// because the bow makes it top-heavy.
render("icon.png", 1024, { background: porcelain, scale: 0.7, dy: 0.01 });
// Android adaptive icon: 108dp canvas, launchers mask to as little as the central 66dp.
render("android-icon-foreground.png", 1024, { scale: 0.56, dy: 0.008 });
render("android-icon-background.png", 512, { background: porcelain, art: "<svg viewBox='0 0 1 1'></svg>", scale: 0.01 });
render("android-icon-monochrome.png", 432, { art: mono, scale: 0.56, dy: 0.008 });
render("favicon.png", 48, { scale: 0.92 });
