// Runs on EAS's build servers (the eas-build-post-install hook). amplify_outputs.json is git-ignored; the root
// .easignore lets eas build upload the Mac's copy (an AMPLIFY_OUTPUTS file variable also works, if it ever fits
// EAS's 4 KB limit). A store build without a backend would run on demo data: fail instead.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
const dest = new URL("../amplify_outputs.json", import.meta.url);
const src = process.env.AMPLIFY_OUTPUTS;
if (src && existsSync(src)) copyFileSync(src, dest);
const text = existsSync(dest) ? readFileSync(dest, "utf8").trim() : "";
if (!text || text === "{}") {
  console.error("No amplify_outputs.json for this build: create apps/mobile/amplify_outputs.json on the Mac (see CLAUDE.md) and build from there.");
  process.exit(1);
}
console.log("amplify_outputs.json is in place.");
